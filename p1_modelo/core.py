"""Núcleo MIRA E17. Unidades SI; aproximación explícita sin tablas ITU."""
from dataclasses import dataclass
from math import pi, sqrt, log10, sin, asin, isfinite

C = 299792458.0

@dataclass(frozen=True)
class Params:
    frequency_hz: float = 300e9
    speed_m_s: float = 3.0
    offset_m: float = 100.0
    gain_rad_s: float = 100.0
    residual_fraction: float = 1.0
    tx_dbm: float = 20.0
    gains_db: float = 60.0
    sensitivity_dbm: float = -70.0
    gas_db_km: float = 10.5
    rain_db_km: float = 0.0
    obstacle_db: float = 0.0
    duration_s: float = 10.0
    step_s: float = 0.001

def validate(p):
    if not (p.frequency_hz > 0 and p.offset_m > 0 and p.speed_m_s >= 0 and p.gain_rad_s >= 0 and 0 <= p.residual_fraction <= 1 and p.duration_s > 0 and 0 < p.step_s <= p.duration_s and p.gas_db_km >= 0 and p.rain_db_km >= 0 and p.obstacle_db >= 0):
        raise ValueError('Parámetros fuera del dominio físico declarado')

def geometry(t, p):
    d = sqrt((p.speed_m_s*t)**2 + p.offset_m**2)
    doppler = -(p.frequency_hz/C)*p.speed_m_s**2*t/d
    return d, doppler

def link(t,p):
    d,_=geometry(t,p)
    fspl=20*log10(4*pi*p.frequency_hz*d/C)
    loss=fspl+(p.gas_db_km+p.rain_db_km)*d/1000+p.obstacle_db
    rx=p.tx_dbm+p.gains_db-loss
    return {'distance_m':d,'fspl_db':fspl,'total_loss_db':loss,'rx_dbm':rx,'margin_db':rx-p.sensitivity_dbm}

def adler_equilibrium(delta_f_hz, gain_rad_s):
    if gain_rad_s <= 0 or abs(2*pi*delta_f_hz)>gain_rad_s: return None
    return asin(2*pi*delta_f_hz/gain_rad_s)

def simulate(p):
    validate(p)
    if p.gain_rad_s * p.step_s > 0.2:
        raise ValueError('Paso demasiado grande para la ganancia K; reduzca step_s')
    count=round(p.duration_s/p.step_s)
    if count>200000: raise ValueError('Demasiados pasos')
    h=p.duration_s/count; phi=0.0; rows=[]
    def rhs(t,y):
        _,fd=geometry(t,p)
        return 2*pi*p.residual_fraction*fd-p.gain_rad_s*sin(y)
    for i in range(count+1):
        t=i*h; d,fd=geometry(t,p); power=link(t,p)
        slope=rhs(t,phi); threshold=abs(2*pi*p.residual_fraction*fd)<=p.gain_rad_s
        rows.append({'time_s':t,'doppler_hz':fd,'phase_rad':phi,'phase_wrapped_rad':(phi+pi)%(2*pi)-pi,'phase_slope_rad_s':slope,'inside_static_threshold':threshold,**power})
        if i<count:
            k1=rhs(t,phi); k2=rhs(t+h/2,phi+h*k1/2); k3=rhs(t+h/2,phi+h*k2/2); k4=rhs(t+h,phi+h*k3)
            phi+=h*(k1+2*k2+2*k3+k4)/6
    return rows

def summarize_service(rows, slope_tolerance_rad_s=1.0):
    """Criterio operativo exploratorio sobre el último 20 % del horizonte.

    No equivale a garantía de enganche de un PLL físico.
    """
    if not rows:
        raise ValueError('Trayectoria vacía')
    tail = rows[max(0, int(.8*len(rows))):]
    turns = [int((r['phase_rad']+pi)//(2*pi)) for r in tail]
    slips = sum(a != b for a,b in zip(turns,turns[1:]))
    max_slope = max(abs(r['phase_slope_rad_s']) for r in tail)
    power_ok = all(r['margin_db'] >= 0 for r in rows)
    sync_ok = slips == 0 and max_slope <= slope_tolerance_rad_s
    return {'power_ok_all_horizon': power_ok, 'sync_ok_last_20_percent': sync_ok,
            'phase_slips_last_20_percent': slips, 'max_phase_slope_last_20_percent_rad_s': max_slope,
            'service_exploratory': power_ok and sync_ok,
            'criterion': 'potencia >= umbral todo el horizonte; sin deslizamientos y |dphi/dt|<=tolerancia en ultimo 20 %'}


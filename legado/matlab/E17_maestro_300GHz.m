function E17_maestro_300GHz
% E17_maestro_300GHz - Suite reproducible completa para E17 (Sheyla Castaneda)
% Curso: Modelado y Simulacion (M&S 2026-II) - Universidad del Magdalena
%
% Integra:
%   1. Contraste con mediciones publicas reales a 300 GHz (Universidad de Niigata, LoS).
%   2. Modelo de atenuacion atmosferica tropical a 300 GHz (gases + lluvia, Santa Marta).
%   3. Acoplamiento de movilidad y efecto Doppler a 300 GHz con sincronizador tipo Adler.
%   4. Atlas dinamico completo (A1 deriva y barridos, A2 bloqueo geometrico,
%      A3 regiones parametricas, A5 regimenes y convergencia desde 3 CI).
%   5. Verificacion numerica Simulink (E17_sincronizador.slx) frente a ode45.
%
% Ejecutar desde la carpeta que contiene 'mediciones.xlsx' (p. ej. E17_300GHz).

clc;
root = fileparts(mfilename('fullpath'));
if isempty(root), root = pwd; end
out = fullfile(root, 'resultados_v04');
if ~exist(out, 'dir'), mkdir(out); end

fprintf('=== INICIANDO SUITE E17 (300 GHz + ATMOSFERA + DOPPLER + ATLAS) ===\n');
fprintf('Carpeta de salida: %s\n', out);

% Configuracion grafica global limpia
set(0, 'DefaultAxesFontName', 'Helvetica');
set(0, 'DefaultAxesFontSize', 10);
set(0, 'DefaultTextFontName', 'Helvetica');

%% 1. CONTRASTE CON MEDICIONES REALES A 300 GHz (NIIGATA - CALLE URBANA)
c0 = 299792458;
fc = 300e9; % 300 GHz (banda sub-THz / 6G)

xlsx_file = fullfile(root, 'mediciones.xlsx');
has_niigata = exist(xlsx_file, 'file') == 2;

if has_niigata
    try
        T_raw = readtable(xlsx_file, 'PreserveVariableNames', true);
        % Extraer columnas numericas: distancia (m), perdida medida (dB), FSPL (dB)
        num_cols = varfun(@isnumeric, T_raw, 'OutputFormat', 'uniform');
        M = table2array(T_raw(:, num_cols));
        % Filtrar filas validas con distancia > 0 y perdida finita
        valid = all(isfinite(M(:, 1:min(3, size(M,2)))), 2) & M(:,1) > 0;
        M = M(valid, :);
        d_meas = M(:, 1);
        pl_meas = M(:, 2);
        if size(M, 2) >= 3 && mean(abs(M(:,3) - (20*log10(4*pi*fc*d_meas/c0)))) < 15
            pl_fspl_ref = M(:, 3);
        else
            pl_fspl_ref = 20*log10(4*pi*fc*d_meas/c0);
        end
    catch
        has_niigata = false;
    end
end

if ~has_niigata
    % Respaldo en caso de ejecucion sin mediciones.xlsx
    fprintf('AVISO: No se encontro mediciones.xlsx; usando vector de respaldo.\n');
    d_meas = linspace(11.29, 77.14, 23)';
    pl_fspl_ref = 20*log10(4*pi*fc*d_meas/c0);
    pl_meas = pl_fspl_ref - 3.02;
end

% Ajuste log-distancia: PL(d) = L0 + 10*n*log10(d/d0) con d0 = 10 m
d0 = 10;
x_log = 10 * log10(d_meas / d0);
p_fit = polyfit(x_log, pl_meas, 1);
n_fit = p_fit(1);
L0_fit = p_fit(2);
pl_fit = polyval(p_fit, x_log);

err_fspl = pl_fspl_ref - pl_meas;
mae_fspl = mean(abs(err_fspl));
rmse_fspl = sqrt(mean(err_fspl.^2));
bias_fspl = mean(err_fspl);

err_fit = pl_fit - pl_meas;
mae_fit = mean(abs(err_fit));
rmse_fit = sqrt(mean(err_fit.^2));
r2_fit = 1 - sum(err_fit.^2) / sum((pl_meas - mean(pl_meas)).^2);

fprintf('\n[1] Contraste 300 GHz (Niigata LoS, N = %d puntos, d = %.2f a %.2f m)\n', ...
    numel(d_meas), min(d_meas), max(d_meas));
fprintf('    FSPL vs Medida -> Sesgo: %+.2f dB | MAE: %.2f dB | RMSE: %.2f dB\n', ...
    bias_fspl, mae_fspl, rmse_fspl);
fprintf('    Ajuste Log-Dist -> n = %.3f, L0(10m) = %.2f dB | MAE: %.2f dB | RMSE: %.2f dB | R2 = %.4f\n', ...
    n_fit, L0_fit, mae_fit, rmse_fit, r2_fit);

T_niigata = table(d_meas, pl_meas, pl_fspl_ref, pl_fit, err_fspl, err_fit, ...
    'VariableNames', {'Distancia_m','PL_medida_dB','FSPL_dB','PL_ajuste_dB','Err_FSPL_dB','Err_Ajuste_dB'});
writetable(T_niigata, fullfile(out, 'niigata_300GHz_analisis.csv'));

f1 = figure('Color','w','Position',[100 100 720 450],'Visible','off');
d_grid = linspace(min(d_meas)*0.9, max(d_meas)*1.05, 200);
plot(d_meas, pl_meas, 'o', 'MarkerSize', 6, 'MarkerFaceColor', [0.12 0.46 0.71], ...
    'MarkerEdgeColor', [0.05 0.25 0.45], 'DisplayName', 'Mediciones 300 GHz (Niigata LoS)');
hold on;
plot(d_grid, 20*log10(4*pi*fc*d_grid/c0), '--', 'Color', [0.85 0.33 0.10], 'LineWidth', 1.6, ...
    'DisplayName', sprintf('Espacio libre FSPL (RMSE = %.2f dB)', rmse_fspl));
plot(d_grid, L0_fit + 10*n_fit*log10(d_grid/d0), '-', 'Color', [0.17 0.63 0.17], 'LineWidth', 1.8, ...
    'DisplayName', sprintf('Ajuste log-distancia (n = %.2f, RMSE = %.2f dB)', n_fit, rmse_fit));
grid on;
xlabel('Distancia Tx-Rx (m)');
ylabel('Perdida de trayectoria (dB)');
title('Contraste con mediciones reales a 300 GHz (calle urbana LoS)');
legend('Location','southeast');
exportgraphics(f1, fullfile(out, 'F1_300GHz_Niigata.png'), 'Resolution', 300);
close(f1);

%% 2. ATENUACION ATMOSFERICA TROPICAL A 300 GHz (SANTA MARTA)
% Referencia ITU-R P.676 (gases a 300 GHz) e ITU-R P.838 (lluvia a 300 GHz)
% Valores representativos a 300 GHz:
%   - Aire seco estandar (rho = 7.5 g/m^3): gamma_g ~ 3.8 dB/km
%   - Atmosfera tropical costera Santa Marta (T=29 C, RH=80%, rho~23 g/m^3): gamma_g ~ 10.5 dB/km
%   - Lluvia ITU-R P.838 a 300 GHz (aprox. k = 1.38, alpha = 0.62): gamma_R = k * R^alpha (dB/km)
gamma_g_std  = 3.8;   % dB/km [Referencia estandar]
gamma_g_trop = 10.5;  % dB/km [Supuesto tropical Santa Marta]
k_rain = 1.38;
alpha_rain = 0.62;
R_rates = [0, 5, 25, 50]; % mm/h: despejado, lluvia leve, fuerte, tormenta tropical
labels_rain = {'Despejado tropical (0 mm/h)', 'Lluvia leve (5 mm/h)', ...
               'Lluvia fuerte (25 mm/h)', 'Tormenta tropical (50 mm/h)'};
colors_rain = [0.12 0.46 0.71; 0.17 0.63 0.17; 0.90 0.55 0.05; 0.80 0.15 0.15];

d_atm = linspace(10, 200, 200)'; % m
L_fs_atm = 20*log10(4*pi*fc*d_atm/c0);

f2 = figure('Color','w','Position',[100 100 720 450],'Visible','off');
plot(d_atm, L_fs_atm, 'k--', 'LineWidth', 1.4, 'DisplayName', 'Espacio libre ideal (sin atmosfera)');
hold on;
atm_table_data = [d_atm, L_fs_atm];
gamma_tot_vec = zeros(size(R_rates));
for i = 1:numel(R_rates)
    gamma_R = k_rain * (R_rates(i)^alpha_rain);
    gamma_tot = gamma_g_trop + gamma_R; % dB/km
    gamma_tot_vec(i) = gamma_tot;
    L_tot = L_fs_atm + gamma_tot * (d_atm / 1000);
    atm_table_data = [atm_table_data, L_tot]; %#ok<AGROW>
    plot(d_atm, L_tot, 'Color', colors_rain(i,:), 'LineWidth', 1.7, ...
        'DisplayName', sprintf('%s (%.1f dB/km)', labels_rain{i}, gamma_tot));
end
grid on;
xlabel('Distancia Tx-Rx (m)');
ylabel('Perdida total estimada (dB)');
title('Efecto de la atmosfera tropical a 300 GHz (gases + lluvia)');
legend('Location','southeast');
exportgraphics(f2, fullfile(out, 'F2_300GHz_Atmosfera_Tropical.png'), 'Resolution', 300);
close(f2);

T_atm = array2table(atm_table_data, 'VariableNames', ...
    {'Distancia_m','FSPL_dB','L_0mmh_dB','L_5mmh_dB','L_25mmh_dB','L_50mmh_dB'});
writetable(T_atm, fullfile(out, 'atmosfera_300GHz.csv'));

fprintf('\n[2] Atmosfera tropical a 300 GHz (gamma_g = %.1f dB/km; estandar = %.1f dB/km)\n', ...
    gamma_g_trop, gamma_g_std);
for i = 1:numel(R_rates)
    fprintf('    R = %2d mm/h -> gamma_total = %5.2f dB/km | Perdida extra a 100 m = %.2f dB\n', ...
        R_rates(i), gamma_tot_vec(i), gamma_tot_vec(i)*0.1);
end

%% 3. ACOPLAMIENTO MOVILIDAD + DOPPLER A 300 GHz -> SINCRONIZADOR ADLER
% Trayectoria recta: Tx en (0,0), Rx en (v*t, b) con b = 20 m, v = 10 m/s
v_rx = 10;    % m/s (36 km/h) [Supuesto]
b_lat = 20;   % m [Supuesto]
t_dop = linspace(-10, 10, 1001)';
d_dop = sqrt(b_lat^2 + (v_rx * t_dop).^2);
fD_300 = -(fc / c0) * (v_rx^2 .* t_dop) ./ d_dop; % Hz (max ~ +-10 kHz)

% Doppler residual no compensado (1% del Doppler total, supuesto ilustrativo)
alpha_res = 0.01;
df_res = alpha_res * fD_300; % Hz (max ~ +-100 Hz)
w_res_max = 2 * pi * max(abs(df_res));

% Dos capacidades de correccion K: una enganchada (K1 > w_res_max) y una que pierde enganche (K2 < w_res_max)
K1 = 800; % rad/s (K1/(2*pi) = 127.3 Hz > 100 Hz -> enganchado)
K2 = 400; % rad/s (K2/(2*pi) =  63.7 Hz < 100 Hz -> deslizamiento de fase)
opts_dop = odeset('RelTol', 1e-8, 'AbsTol', 1e-10);

df_fun = @(tt) alpha_res * (-(fc / c0) * (v_rx^2 * tt) / sqrt(b_lat^2 + (v_rx * tt)^2));
[t1, phi1] = ode45(@(tt, ph) 2*pi*df_fun(tt) - K1*sin(ph), [-10 10], 0, opts_dop);
[t2, phi2] = ode45(@(tt, ph) 2*pi*df_fun(tt) - K2*sin(ph), [-10 10], 0, opts_dop);

f3 = figure('Color','w','Position',[100 100 760 520],'Visible','off');
subplot(2,1,1);
plot(t_dop, fD_300/1e3, 'Color', [0.12 0.46 0.71], 'LineWidth', 1.7);
grid on;
ylabel('Doppler f_D (kHz)');
title('Movilidad a 300 GHz (v = 10 m/s, b = 20 m): Doppler y respuesta de fase');
xline(0, ':k');

subplot(2,1,2);
plot(t1, phi1, '-', 'Color', [0.17 0.63 0.17], 'LineWidth', 1.7, ...
    'DisplayName', sprintf('K = %d rad/s (enganchado, |2\\pi\\Deltaf| < K)', K1));
hold on;
plot(t2, phi2, '-', 'Color', [0.80 0.15 0.15], 'LineWidth', 1.7, ...
    'DisplayName', sprintf('K = %d rad/s (perdida de enganche)', K2));
grid on;
xlabel('Tiempo (s)');
ylabel('Fase del sincronizador (rad)');
legend('Location','best');
xline(0, ':k', 'HandleVisibility','off');
exportgraphics(f3, fullfile(out, 'F3_300GHz_Doppler_Sincronizador.png'), 'Resolution', 300);
close(f3);

phi1_i = interp1(t1, phi1, t_dop);
phi2_i = interp1(t2, phi2, t_dop);
writetable(table(t_dop, d_dop, fD_300, df_res, phi1_i, phi2_i, ...
    'VariableNames', {'t_s','d_m','fD_Hz','df_res_Hz','phi_K800_rad','phi_K400_rad'}), ...
    fullfile(out, 'doppler_sincronizador_300GHz.csv'));

fprintf('\n[3] Doppler a 300 GHz: max |fD| = %.2f kHz | max |df_res| = %.2f Hz (umbral K = %.1f rad/s)\n', ...
    max(abs(fD_300))/1e3, max(abs(df_res)), w_res_max);

%% 4. ATLAS DINAMICO COMPLETO (A1, A2, A3, A5) CON GRAFICAS LIMPIAS
opts = odeset('RelTol', 1e-9, 'AbsTol', 1e-11, 'MaxStep', 0.1);

% A1: Deriva media normalizada vs analitica
r = linspace(-1.6, 1.6, 161);
num = zeros(size(r));
for j = 1:numel(r)
    [t, y] = ode45(@(~,x) r(j) - sin(x), [0 300], 0, opts);
    num(j) = (y(end) - interp1(t, y, 150)) / 150;
end
exact = sign(r) .* sqrt(max(r.^2 - 1, 0));
err_a1 = num - exact;

fA1 = figure('Color','w','Position',[100 100 720 440],'Visible','off');
plot(r, num, '.', 'MarkerSize', 10, 'Color', [0.12 0.46 0.71], 'DisplayName', 'Integracion ode45');
hold on;
plot(r, exact, 'k-', 'LineWidth', 1.5, 'DisplayName', 'Solucion analitica');
xline(-1, '--r', 'HandleVisibility','off');
xline(1, '--r', 'HandleVisibility','off');
grid on;
xlabel('Parametro normalizado r = 2\pi\Deltaf / K');
ylabel('Deriva media normalizada');
title('A1 - Enganche y deriva media del sincronizador auxiliar');
legend('Location','northwest');
exportgraphics(fA1, fullfile(out, 'A1_deriva.png'), 'Resolution', 300);
close(fA1);

writetable(table(r', num', exact', err_a1', ...
    'VariableNames', {'r','deriva_numerica','deriva_exacta','error'}), ...
    fullfile(out, 'A1_datos.csv'));

% Barridos de ida y vuelta con continuacion
rr = linspace(-1.4, 1.4, 141);
ida = zeros(size(rr)); vuelta = ida; y0 = 0;
for j = 1:numel(rr)
    [~, y] = ode45(@(~,x) rr(j) - sin(x), [0 80], y0, opts);
    y0 = y(end); ida(j) = atan2(sin(y0), cos(y0));
end
y0 = 0;
for j = numel(rr):-1:1
    [~, y] = ode45(@(~,x) rr(j) - sin(x), [0 80], y0, opts);
    y0 = y(end); vuelta(j) = atan2(sin(y0), cos(y0));
end
writetable(table(rr', ida', vuelta', ...
    'VariableNames', {'r','fase_ida_rad','fase_vuelta_rad'}), ...
    fullfile(out, 'A1_barridos.csv'));

% A2: Contacto geometrico
mu = linspace(-1, 1, 201); b_par = 1;
duration = 2 * sqrt(max(-mu / b_par, 0));
fA2 = figure('Color','w','Position',[100 100 720 440],'Visible','off');
plot(mu, duration, 'LineWidth', 1.8, 'Color', [0.12 0.46 0.71]);
hold on; xline(0, '--r', 'LineWidth', 1.2);
grid on;
xlabel('Despejamiento minimo \mu (m)');
ylabel('Duracion del bloqueo (s)');
title('A2 - Contacto geometrico de visibilidad (no grazing de atractor)');
exportgraphics(fA2, fullfile(out, 'A2_bloqueo.png'), 'Resolution', 300);
close(fA2);

% A3: Plano parametrico (Delta f, K)
F = linspace(-15, 15, 300);
K_vec = linspace(1, 100, 250);
[FF, KK] = meshgrid(F, K_vec);
locked = double(abs(2*pi*FF) < KK);
fA3 = figure('Color','w','Position',[100 100 720 440],'Visible','off');
imagesc(F, K_vec, locked); axis xy; hold on;
colormap([0.24 0.30 0.65; 0.96 0.85 0.25]);
plot(F, 2*pi*abs(F), 'k--', 'LineWidth', 1.6);
xlabel('\Deltaf residual (Hz)');
ylabel('Capacidad de correccion K (rad/s)');
title('A3 - Regiones parametricas de enganche (fronteras codim-1)');
cb = colorbar; cb.Ticks = [0 1]; cb.TickLabels = {'Deriva', 'Enganche'};
exportgraphics(fA3, fullfile(out, 'A3_plano.png'), 'Resolution', 300);
close(fA3);

% A5: Tres regimenes + convergencia desde 3 condiciones iniciales
fA5 = figure('Color','w','Position',[100 100 760 440],'Visible','off');
subplot(1,2,1); hold on;
cols5 = [0.12 0.46 0.71; 0.90 0.55 0.05; 0.80 0.15 0.15];
q_vals = [0.50, 0.98, 1.20];
for k = 1:3
    [t, y] = ode45(@(~,x) q_vals(k) - sin(x), [0 60], 0, opts);
    plot(t, y, 'Color', cols5(k,:), 'LineWidth', 1.6, 'DisplayName', sprintf('r = %.2f', q_vals(k)));
end
grid on; xlabel('Tiempo normalizado Kt'); ylabel('Fase sin envolver (rad)');
title('A5a - Tres regimenes dinamicos'); legend('Location','northwest');

subplot(1,2,2); hold on;
ci_vals = [-1.5, 0.0, 1.5];
for k = 1:3
    [t, y] = ode45(@(~,x) 0.5 - sin(x), [0 15], ci_vals(k), opts);
    plot(t, y, 'LineWidth', 1.6, 'DisplayName', sprintf('\\phi_0 = %.1f rad', ci_vals(k)));
end
yline(asin(0.5), 'k--', 'DisplayName', '\phi_s = asin(0.5)');
grid on; xlabel('Tiempo normalizado Kt'); ylabel('Fase (rad)');
title('A5b - Convergencia (r = 0.50, 3 CI)'); legend('Location','southeast');
exportgraphics(fA5, fullfile(out, 'A5_regimenes.png'), 'Resolution', 300);
close(fA5);

%% 5. VERIFICACION SIMULINK VS ODE45 (si Simulink esta disponible)
sim_err_max = NaN; sim_rmse = NaN;
try
    model = 'E17_sincronizador';
    if bdIsLoaded(model), close_system(model, 0); end
    new_system(model);
    add_block('simulink/Sources/Constant', [model '/r'], 'Value', '0.5', 'Position', [30 70 75 100]);
    add_block('simulink/Math Operations/Sum', [model '/Sum'], 'Inputs', '+-', 'Position', [130 72 155 118]);
    add_block('simulink/Continuous/Integrator', [model '/Fase'], 'InitialCondition', '0', 'Position', [210 75 240 105]);
    add_block('simulink/Math Operations/Trigonometric Function', [model '/Seno'], 'Operator', 'sin', 'Position', [210 160 250 190]);
    add_block('simulink/Sinks/Out1', [model '/Salida'], 'Position', [330 75 360 105]);
    add_line(model, 'r/1', 'Sum/1');
    add_line(model, 'Sum/1', 'Fase/1');
    add_line(model, 'Fase/1', 'Salida/1');
    add_line(model, 'Fase/1', 'Seno/1');
    add_line(model, 'Seno/1', 'Sum/2');
    set_param(model, 'Solver', 'ode45', 'StopTime', '60', 'RelTol', '1e-8', 'AbsTol', '1e-10', 'SaveOutput', 'on');
    slx_path = fullfile(out, [model '.slx']);
    save_system(model, slx_path);

    s = sim(model);
    v = s.yout{1}.Values;
    [t_s, y_s] = ode45(@(~,x) 0.5 - sin(x), v.Time, 0, opts);
    e_s = v.Data - y_s;
    sim_err_max = max(abs(e_s));
    sim_rmse = sqrt(mean(e_s.^2));
    writetable(table(t_s, v.Data, y_s, e_s, ...
        'VariableNames', {'tiempo','simulink','ode45','error'}), ...
        fullfile(out, 'comparacion_simulink_ode45.csv'));

    fS = figure('Color','w','Position',[100 100 720 420],'Visible','off');
    plot(t_s, v.Data, 'b-', 'LineWidth', 1.8, 'DisplayName', 'Simulink (ode45)');
    hold on;
    plot(t_s, y_s, 'r--', 'LineWidth', 1.5, 'DisplayName', 'MATLAB ode45');
    grid on;
    xlabel('Tiempo normalizado Kt'); ylabel('Fase (rad)');
    title(sprintf('Verificacion Simulink vs ode45 (r = 0.5, err max = %.2e rad)', sim_err_max));
    legend('Location','southeast');
    exportgraphics(fS, fullfile(out, 'A6_simulink_vs_ode45.png'), 'Resolution', 300);
    close(fS);
    close_system(model, 0);
    fprintf('\n[5] Simulink vs ode45 (r = 0.5): Error max = %.4e rad | RMSE = %.4e rad\n', sim_err_max, sim_rmse);
catch ME
    fprintf('\n[5] Simulink omitido: %s\n', ME.message);
end

%% 6. RESUMEN Y EMPAQUETADO
T_res = table( ...
    {'Niigata_300GHz_N'; 'FSPL_Bias_dB'; 'FSPL_MAE_dB'; 'FSPL_RMSE_dB'; ...
     'LogDist_n'; 'LogDist_L0_10m_dB'; 'LogDist_RMSE_dB'; 'LogDist_R2'; ...
     'Atm_Tropical_0mmh_dBkm'; 'Atm_Tropical_50mmh_dBkm'; ...
     'Doppler_300GHz_Max_kHz'; 'A1_Max_Err'; 'Simulink_Max_Err_rad'; 'Simulink_RMSE_rad'}, ...
    [numel(d_meas); bias_fspl; mae_fspl; rmse_fspl; ...
     n_fit; L0_fit; rmse_fit; r2_fit; ...
     gamma_tot_vec(1); gamma_tot_vec(end); ...
     max(abs(fD_300))/1e3; max(abs(err_a1)); sim_err_max; sim_rmse], ...
    'VariableNames', {'Metrica','Valor'});
writetable(T_res, fullfile(out, 'resumen_metricas_E17_v04.csv'));

zip_path = fullfile(root, 'E17_v04_resultados.zip');
zip(zip_path, out);
fprintf('\n=== SUITE E17 FINALIZADA ===\nZIP generado: %s\n', zip_path);
end

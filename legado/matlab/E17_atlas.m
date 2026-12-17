function E17_atlas
% E17 W1-3: modelo auxiliar Adler. Parametros ilustrativos; no son medidas.
% Ejecutar E17_atlas en MATLAB desde esta carpeta.
root=fileparts(mfilename('fullpath')); out=fullfile(root,'resultados');
if ~exist(out,'dir'), mkdir(out); end
r=linspace(-1.6,1.6,161); num=zeros(size(r)); err=zeros(size(r));
opts=odeset('RelTol',1e-9,'AbsTol',1e-11,'MaxStep',0.1);
for j=1:numel(r)
  [t,y]=ode45(@(~,x) r(j)-sin(x),[0 300],0,opts);
  num(j)=(y(end)-interp1(t,y,150))/150;
end
exact=sign(r).*sqrt(max(r.^2-1,0)); err=num-exact;
f=figure('Color','w'); plot(r,num,'.',r,exact,'k-','LineWidth',1.4); xline(-1,'--'); xline(1,'--'); grid on; xlabel('r = 2πΔf/K'); ylabel('Deriva media normalizada'); legend('ode45','Analítica','Location','northwest'); title('A1 — Enganche y deriva (candidato auxiliar)'); saveas(f,fullfile(out,'A1_deriva.png'));
writetable(table(r',num',exact',err','VariableNames',{'r','deriva_numerica','deriva_exacta','error'}),fullfile(out,'A1_datos.csv'));
% Barridos con continuacion, ida y vuelta. Salida circular y transitorio finito.
rr=linspace(-1.4,1.4,141); ida=zeros(size(rr)); vuelta=ida; y0=0;
for j=1:numel(rr), [~,y]=ode45(@(~,x) rr(j)-sin(x),[0 80],y0,opts); y0=y(end); ida(j)=atan2(sin(y0),cos(y0)); end
y0=0; for j=numel(rr):-1:1, [~,y]=ode45(@(~,x) rr(j)-sin(x),[0 80],y0,opts); y0=y(end); vuelta(j)=atan2(sin(y0),cos(y0)); end
writetable(table(rr',ida',vuelta','VariableNames',{'r','fase_ida_rad','fase_vuelta_rad'}),fullfile(out,'A1_barridos.csv'));
f=figure('Color','w'); hold on; for q=[0.5 0.98 1.2], [t,y]=ode45(@(~,x) q-sin(x),[0 60],0,opts); plot(t,y,'DisplayName',sprintf('r=%.2f',q)); end; grid on; xlabel('Tiempo normalizado Kt'); ylabel('Fase sin envolver (rad)'); legend('show'); title('A5 — Tres regímenes'); saveas(f,fullfile(out,'A5_regimenes.png'));
mu=linspace(-1,1,201); b=1; duration=2*sqrt(max(-mu/b,0)); f=figure('Color','w'); plot(mu,duration,'LineWidth',1.6); grid on; xline(0,'--'); xlabel('Despejamiento mínimo μ (m)'); ylabel('Duración bloqueo (s)'); title('A2 — Contacto geométrico, no grazing de atractor'); saveas(f,fullfile(out,'A2_bloqueo.png'));
F=linspace(-15,15,300); K=linspace(1,100,250); [FF,KK]=meshgrid(F,K); locked=abs(2*pi*FF)<KK; f=figure('Color','w'); imagesc(F,K,locked); axis xy; hold on; plot(F,2*pi*abs(F),'k--','LineWidth',1.4); xlabel('Δf residual (Hz)'); ylabel('K (rad/s)'); title('A3 — Regiones paramétricas, sin punto codim-2'); colorbar; saveas(f,fullfile(out,'A3_plano.png'));
fprintf('Resultados en %s\nMáximo error de deriva, ventana finita: %.5g\n',out,max(abs(err)));
fprintf('Construya el Simulink con E17_crear_simulink y verifique la salida.\n');
end

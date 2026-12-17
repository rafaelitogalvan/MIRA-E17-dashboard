function E17_comparar
% Compara fase para r=0.5 usando modelo de Simulink y ode45.
base=fileparts(mfilename('fullpath')); model='E17_sincronizador';
load_system(fullfile(base,[model '.slx']));
if getSimulinkBlockHandle([model '/Salida']) == -1
 add_block('simulink/Sinks/Out1',[model '/Salida']);
 add_line(model,'Fase/1','Salida/1');
end
set_param(model,'SaveOutput','on');
s=sim(model); v=s.yout{1}.Values;
opt=odeset('RelTol',1e-9,'AbsTol',1e-11);
[t,y]=ode45(@(~,x)0.5-sin(x),v.Time,0,opt);
e=v.Data-y;
T=table(t,v.Data,y,e,'VariableNames',{'tiempo','simulink','ode45','error'});
writetable(T,fullfile(base,'resultados','comparacion_simulink_ode45.csv'));
fprintf('Error maximo: %.12g rad; RMSE: %.12g rad\n',max(abs(e)),sqrt(mean(e.^2)));
figure('Color','w'); plot(t,v.Data,'b-',t,y,'r--','LineWidth',1.3); grid on;
xlabel('Tiempo normalizado Kt'); ylabel('Fase (rad)'); legend('Simulink','ode45');
saveas(gcf,fullfile(base,'resultados','comparacion_simulink_ode45.png'));
end

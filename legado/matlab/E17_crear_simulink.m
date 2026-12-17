function E17_crear_simulink
% Crea un modelo Simulink del sincronizador auxiliar normalizado.
% Requiere licencia de Simulink. Modelo generado y guardado localmente.
model='E17_sincronizador'; if bdIsLoaded(model), close_system(model,0); end
new_system(model); open_system(model);
add_block('simulink/Sources/Constant',[model '/r'],'Value','0.5','Position',[30 70 75 100]);
add_block('simulink/Math Operations/Sum',[model '/Sum'],'Inputs','+-','Position',[130 72 155 118]);
add_block('simulink/Continuous/Integrator',[model '/Fase'],'InitialCondition','0','Position',[210 75 240 105]);
add_block('simulink/Math Operations/Trigonometric Function',[model '/Seno'],'Operator','sin','Position',[210 160 250 190]);
add_block('simulink/Sinks/Scope',[model '/Scope'],'Position',[330 70 360 105]);
add_line(model,'r/1','Sum/1'); add_line(model,'Sum/1','Fase/1'); add_line(model,'Fase/1','Scope/1'); add_line(model,'Fase/1','Seno/1'); add_line(model,'Seno/1','Sum/2');
set_param(model,'Solver','ode45','StopTime','60','RelTol','1e-8','AbsTol','1e-10');
out=fullfile(fileparts(mfilename('fullpath')),[model '.slx']); save_system(model,out); fprintf('Modelo creado: %s\n',out);
end

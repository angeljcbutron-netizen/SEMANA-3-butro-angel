<?php
require __DIR__.'/db.php';
if($_SERVER['REQUEST_METHOD']!=='POST')output(['ok'=>false,'error'=>'Solo POST'],405);
try{
 $raw=file_get_contents('php://input');if(strlen($raw)>3000000)output(['ok'=>false,'error'=>'Simulación demasiado grande'],413);
 $s=json_decode($raw,true,512,JSON_THROW_ON_ERROR);
 $names=['detencion','deterioro','oscilaciones','sensores'];$types=['NORMAL'=>'NORMAL','ESTRES'=>'ESTRES','MAL_CONDICIONADO'=>'MAL_CONDICIONADO'];
 if(!in_array($s['module']??'', $names,true)||!isset($types[$s['scenario']??''])||!is_array($s['params']??null)||!is_array($s['methods']??null)||count($s['methods'])<1||count($s['methods'])>20)throw new Exception('Estructura de simulación no válida');
 $pdo=db();$pdo->beginTransaction();
 $q=$pdo->prepare('SELECT id FROM caso_estudio WHERE codigo=?');$q->execute([$s['module']]);$case=$q->fetchColumn();if(!$case)throw new Exception('Importa primero modelo_semana2.sql');
 $q=$pdo->prepare('INSERT INTO escenario(caso_id,tipo,parametros_json,fuente_datos) VALUES(?,?,?,?)');$q->execute([$case,$s['scenario'],json_encode($s['params'],JSON_THROW_ON_ERROR),'Sintético académico']);$scenarioId=$pdo->lastInsertId();
 $q=$pdo->prepare('INSERT INTO simulacion(escenario_id,estado,parametros_ejecutados_json,resultado_completo_json) VALUES(?,?,?,?)');$q->execute([$scenarioId,'COMPLETADA',json_encode($s['params'],JSON_THROW_ON_ERROR),json_encode($s,JSON_THROW_ON_ERROR)]);$simId=$pdo->lastInsertId();
 $qm=$pdo->prepare('INSERT INTO ejecucion_metodo(simulacion_id,metodo,tolerancia,paso,max_iter,convergio,tiempo_ms) VALUES(?,?,?,?,?,?,?)');
 $qi=$pdo->prepare('INSERT INTO iteracion_resultado(ejecucion_id,numero,aproximacion_json,residual,error_abs,error_rel) VALUES(?,?,?,?,?,?)');
 $qr=$pdo->prepare('INSERT INTO resultado_resumen(ejecucion_id,referencia,valor_json,metrica_error_json,interpretacion) VALUES(?,?,?,?,?)');
 foreach($s['methods'] as $m){$config=$m['config']??[];$qm->execute([$simId,substr((string)($m['name']??'Método'),0,100),$config['tolerancia']??null,$config['paso']??null,$config['max_iter']??null,!empty($m['convergio'])?1:0,$s['elapsed']??null]);$methodId=$pdo->lastInsertId();$hist=$m['history']??[];if(!is_array($hist)||count($hist)>20000)throw new Exception('Demasiadas iteraciones');foreach($hist as $z){$qi->execute([$methodId,$z['numero']??0,json_encode($z['aproximacion']??null),$z['residual']??null,$z['error_abs']??null,$z['error_rel']??null]);}$qr->execute([$methodId,(string)($m['reference']??''),json_encode(['valor'=>$m['approx']??null]),json_encode(['error_abs'=>$m['error_abs']??null,'error_rel'=>$m['error_rel']??null]),(string)($s['numeric']??'')]);}
 $pdo->commit();output(['ok'=>true,'id'=>(int)$simId]);
}catch(Throwable $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();fail($e);}

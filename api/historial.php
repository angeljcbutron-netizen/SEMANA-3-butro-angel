<?php
require __DIR__.'/db.php';
try{$q=db()->query('SELECT s.id,c.nombre AS caso,e.tipo,s.fecha FROM simulacion s JOIN escenario e ON e.id=s.escenario_id JOIN caso_estudio c ON c.id=e.caso_id ORDER BY s.id DESC LIMIT 100');output(['ok'=>true,'items'=>$q->fetchAll()]);}catch(Throwable $e){fail($e);}

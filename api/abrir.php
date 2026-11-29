<?php
require __DIR__.'/db.php';
try{$id=filter_input(INPUT_GET,'id',FILTER_VALIDATE_INT);if(!$id||$id<1)output(['ok'=>false,'error'=>'ID inválido'],400);$q=db()->prepare('SELECT resultado_completo_json FROM simulacion WHERE id=?');$q->execute([$id]);$raw=$q->fetchColumn();if($raw===false)output(['ok'=>false,'error'=>'No encontrada'],404);output(['ok'=>true,'simulation'=>json_decode($raw,true,512,JSON_THROW_ON_ERROR)]);}catch(Throwable $e){fail($e);}

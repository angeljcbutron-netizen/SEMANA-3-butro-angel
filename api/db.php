<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function db(){ $pdo=new PDO('mysql:host=127.0.0.1;dbname=simtele_risk;charset=utf8mb4','root','',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);return $pdo; }
function output($data,$status=200){http_response_code($status);echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
function fail($e){output(['ok'=>false,'error'=>$e->getMessage()],500);}

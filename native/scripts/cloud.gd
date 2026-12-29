extends Node
## Desktop OAuth (system browser, PKCE, loopback only) and Firestore REST.
## The Firebase token and refresh token live in memory only. No service account.
signal changed
const API_KEY="AIzaSyB6d4D2ti5kVM2QcTFz6jfp-hF5Bix487g"
const ROOT="https://firestore.googleapis.com/v1/projects/cinzas-do-ermo/databases/(default)/documents"
const CONFIG="user://google-desktop-oauth.json"
var uid=""
var email=""
var id_token=""
var refresh_token=""
var expires_at=0
var remote={}
var remote_revision=-1
var remote_time=""
var busy=false
var status="Modo local · sincronização manual"
var server=TCPServer.new()
var peer:StreamPeerTCP
var incoming=""
var verifier=""
var oauth_state=""
var redirect=""
var oauth_config={}
var deadline=0
var peer_deadline=0

func config() -> Dictionary:
	if not FileAccess.file_exists(CONFIG):return {}
	var file=FileAccess.open(CONFIG,FileAccess.READ)
	if file==null or file.get_length()>20000:return {}
	var raw=JSON.parse_string(file.get_as_text())
	if not raw is Dictionary or not raw.get("installed") is Dictionary:return {}
	var d=raw.installed
	if not d.get("client_id","") is String or not d.get("client_secret","") is String:return {}
	if not d.client_id.ends_with(".apps.googleusercontent.com") or d.client_secret.is_empty():return {}
	return {"client_id":d.client_id,"client_secret":d.client_secret}

func report(message:String):
	status=message
	changed.emit()

func random_urlsafe() -> String:
	return urlsafe(Crypto.new().generate_random_bytes(32))

func urlsafe(data:PackedByteArray) -> String:
	return Marshalls.raw_to_base64(data).replace("+","-").replace("/","_").replace("=","")

func form(data:Dictionary) -> String:
	var fields=[]
	for key in data:fields.append(str(key).uri_encode()+"="+str(data[key]).uri_encode())
	return "&".join(fields)

func parse_query(path:String) -> Dictionary:
	var out={}
	if not "?" in path:return out
	for part in path.split("?",true,1)[1].split("&"):
		var pair=part.split("=",true,1)
		if pair.size()==2:out[pair[0].uri_decode()]=pair[1].uri_decode()
	return out

func login():
	if busy or uid!="":return
	oauth_config=config()
	if oauth_config.is_empty():
		report("Falta o JSON OAuth do tipo Aplicativo para computador.")
		return
	var port=0
	for i in range(20):
		var candidate=49152+int(randi()%16383)
		if server.listen(candidate,"127.0.0.1")==OK:
			port=candidate
			break
	if port==0:
		report("Não foi possível abrir a porta local de autenticação.")
		return
	verifier=random_urlsafe()
	oauth_state=random_urlsafe()
	redirect="http://127.0.0.1:%d/"%port
	var params={"client_id":oauth_config.client_id,"redirect_uri":redirect,"response_type":"code","scope":"openid email profile","state":oauth_state,"code_challenge":urlsafe(verifier.sha256_buffer()),"code_challenge_method":"S256","prompt":"select_account"}
	busy=true
	deadline=Time.get_ticks_msec()+180000
	report("Autoriza no navegador · aguarda o retorno ao jogo.")
	if OS.shell_open("https://accounts.google.com/o/oauth2/v2/auth?"+form(params))!=OK:cancel()

func cancel():
	if server.is_listening():
		close_listener()
		oauth_config={}
		verifier=""
		oauth_state=""
		busy=false
		report("Entrada cancelada. Perfil local preservado.")

func close_listener():
	if peer!=null:peer.disconnect_from_host()
	peer=null
	incoming=""
	server.stop()

func callback_reply(ok:bool):
	if peer==null:return
	var message="Autorizacao recebida. Volta ao Cinzas do Ermo." if ok else "Retorno invalido. Tenta novamente no jogo."
	var body=("<!doctype html><meta charset=utf-8><title>Cinzas do Ermo</title><p>"+message+"</p>").to_utf8_buffer()
	var headers=("HTTP/1.1 %s\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Length: %d\r\n\r\n"%["200 OK" if ok else "400 Bad Request",body.size()]).to_utf8_buffer()
	peer.put_data(headers+body)
	peer.disconnect_from_host()
	peer=null
	incoming=""

func _process(_dt):
	if not server.is_listening():return
	var now=Time.get_ticks_msec()
	if now>=deadline:
		cancel()
		return
	if peer==null and server.is_connection_available():
		peer=server.take_connection()
		peer_deadline=now+5000
		incoming=""
	if peer==null:return
	peer.poll()
	if peer.get_status()!=StreamPeerTCP.STATUS_CONNECTED or now>=peer_deadline:
		peer.disconnect_from_host()
		peer=null
		incoming=""
		return
	var count=peer.get_available_bytes()
	if count>0:
		incoming+=peer.get_utf8_string(mini(count,8192))
	if incoming.length()>8192:
		callback_reply(false)
		return
	if not "\r\n\r\n" in incoming:return
	var line=incoming.split("\r\n",true,1)[0].split(" ")
	var args=parse_query(line[1]) if line.size()==3 and line[0]=="GET" and line[1].begins_with("/?") else {}
	if args.get("state")!=oauth_state:
		callback_reply(false)
		return
	var code=args.get("code","")
	callback_reply(not code.is_empty())
	close_listener()
	if code.is_empty():
		busy=false
		oauth_config={}
		verifier=""
		oauth_state=""
		report("Google não autorizou esta sessão.")
		return
	exchange(code)

func request(url:String,method:int=HTTPClient.METHOD_GET,headers:PackedStringArray=[],body:String="") -> Dictionary:
	var req=HTTPRequest.new()
	req.timeout=20
	req.body_size_limit=1100000
	req.max_redirects=0
	add_child(req)
	var err=req.request(url,headers,method,body)
	if err!=OK:
		req.queue_free()
		return {"status":0}
	var result=await req.request_completed
	req.queue_free()
	return {"status":int(result[1]) if result[0]==HTTPRequest.RESULT_SUCCESS else 0,"data":JSON.parse_string(result[3].get_string_from_utf8())}

func exchange(code:String):
	var params={"code":code,"client_id":oauth_config.client_id,"client_secret":oauth_config.client_secret,"redirect_uri":redirect,"grant_type":"authorization_code","code_verifier":verifier}
	oauth_config={}
	verifier=""
	oauth_state=""
	var res=await request("https://oauth2.googleapis.com/token",HTTPClient.METHOD_POST,["Content-Type: application/x-www-form-urlencoded"],form(params))
	if res.status!=200 or not res.get("data") is Dictionary or not res.data.get("access_token") is String:
		busy=false
		report("Google recusou o retorno OAuth. Confere o cliente desktop.")
		return
	var assertion={"postBody":form({"access_token":res.data.access_token,"providerId":"google.com"}),"requestUri":"http://localhost","returnSecureToken":true,"returnIdpCredential":true}
	res=await request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key="+API_KEY,HTTPClient.METHOD_POST,["Content-Type: application/json"],JSON.stringify(assertion))
	if res.status!=200 or not res.get("data") is Dictionary or not accept_session(res.data):
		busy=false
		report("Firebase recusou o login. Confere o provedor Google e o cliente OAuth autorizado.")
		return
	await read_remote_internal()
	busy=false
	changed.emit()

func accept_session(data:Dictionary) -> bool:
	if not data.get("localId") is String or not data.get("idToken") is String or not data.get("refreshToken") is String:return false
	if data.localId.is_empty() or "/" in data.localId or data.idToken.is_empty():return false
	uid=data.localId
	email=str(data.get("email","Conta Google"))
	id_token=data.idToken
	refresh_token=data.refreshToken
	expires_at=Time.get_ticks_msec()+maxi(0,int(data.get("expiresIn",3600))-90)*1000
	return true

func ensure_token() -> bool:
	if uid.is_empty():return false
	if Time.get_ticks_msec()<expires_at:return true
	var res=await request("https://securetoken.googleapis.com/v1/token?key="+API_KEY,HTTPClient.METHOD_POST,["Content-Type: application/x-www-form-urlencoded"],form({"grant_type":"refresh_token","refresh_token":refresh_token}))
	var d=res.get("data")
	if res.status!=200 or not d is Dictionary or d.get("user_id")!=uid or not d.get("id_token") is String or not d.get("refresh_token") is String:return false
	id_token=d.id_token
	refresh_token=d.refresh_token
	expires_at=Time.get_ticks_msec()+maxi(0,int(d.get("expires_in",3600))-90)*1000
	return true

func auth_headers() -> PackedStringArray:
	return ["Authorization: Bearer "+id_token,"Content-Type: application/json"]

func reset_preview():
	remote={}
	remote_revision=-1
	remote_time=""

func read_remote():
	if busy or uid=="":return
	busy=true
	report("Consultando progresso online…")
	await read_remote_internal()
	busy=false
	changed.emit()

func read_remote_internal():
	reset_preview()
	if not await ensure_token():
		report("Sessão vencida. Sai da conta e entra novamente.")
		return
	var res=await request(ROOT+"/players/"+uid.uri_encode(),HTTPClient.METHOD_GET,auth_headers())
	if res.status==404:
		remote_revision=0
		report("Conta sem perfil online. Podes enviar uma cópia local.")
		return
	if res.status!=200 or not res.get("data") is Dictionary or not decode_remote(res.data):
		report("Falha ao consultar o perfil online · código %d. Nada foi alterado."%res.status)
		return
	report("Perfil online disponível · revisão %d"%remote_revision)

func decode_remote(doc:Dictionary) -> bool:
	var fields=doc.get("fields")
	if not fields is Dictionary or not fields.get("payload") is Dictionary or not fields.get("revision") is Dictionary:return false
	var payload=fields.payload.get("stringValue","")
	var version=fields.revision.get("integerValue","")
	var stamp=doc.get("updateTime","")
	if not payload is String or payload.length()>300000 or not str(version).is_valid_int() or int(version)<1 or not stamp is String or stamp.is_empty():return false
	var normalized=Save.normalize(Save.decode(payload))
	if normalized.is_empty():return false
	remote=normalized
	remote_revision=int(version)
	remote_time=stamp
	return true

func commit_body(payload:String,revision:int,stamp:String,account:String) -> Dictionary:
	var name="projects/cinzas-do-ermo/databases/(default)/documents/players/"+account
	return {"writes":[{"update":{"name":name,"fields":{"payload":{"stringValue":payload},"revision":{"integerValue":str(revision+1)}}},"updateTransforms":[{"fieldPath":"updatedAt","setToServerValue":"REQUEST_TIME"}],"currentDocument":{"exists":false} if revision==0 else {"updateTime":stamp}}]}

func upload():
	if busy or uid=="" or remote_revision<0:return
	var payload=JSON.stringify(Save.profile)
	if payload.length()>300000:
		report("Perfil grande demais para o Firestore. Exporta uma cópia.")
		return
	busy=true
	report("Enviando a cópia local…")
	if not await ensure_token():
		busy=false
		report("Sessão vencida. Sai da conta e entra novamente.")
		return
	var res=await request(ROOT+":commit",HTTPClient.METHOD_POST,auth_headers(),JSON.stringify(commit_body(payload,remote_revision,remote_time,uid)))
	if res.status==200:
		await read_remote_internal()
		busy=false
		report("Envio concluído. "+status)
		return
	reset_preview()
	busy=false
	report("Envio recusado · código %d. Atualiza a prévia antes de tentar novamente; progresso local preservado."%res.status)

func download() -> bool:
	if busy or uid=="" or remote_revision<1 or remote.is_empty():return false
	# Backup unique per retrieval, independent of the rolling save backup.
	var old=Save.profile
	if not Save.test_mode:
		var path="user://antes-da-nuvem-%d.json"%Time.get_ticks_usec()
		var file=FileAccess.open(path,FileAccess.WRITE)
		if file==null:return false
		file.store_string(JSON.stringify(old))
		file.flush()
		if file.get_error()!=OK:
			file.close()
			return false
		file.close()
	Save.profile=remote.duplicate(true)
	Save.refresh()
	if not Save.persist():
		Save.profile=old
		return false
	report("Perfil online carregado · cópia local anterior preservada.")
	return true

func logout():
	if busy:return
	uid=""
	email=""
	id_token=""
	refresh_token=""
	expires_at=0
	reset_preview()
	report("Sessão Google encerrada. Perfil local permanece neste computador.")

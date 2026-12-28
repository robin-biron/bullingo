"""Les services en ligne de Bullingo, en local et en HTTPS : base de données (lecture, écriture, flux en direct) et comptes.

Deux modes, avec les mêmes tests :
- par défaut, une imitation en mémoire, rapide ;
- sous « firebase emulators:exec » (variable FIREBASE_DATABASE_EMULATOR_HOST), les vrais services de Firebase et tes vraies règles.
"""
import http.client, json, os, queue, re, ssl, subprocess, tempfile, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOTE_BASE = 'essai-default-rtdb.europe-west1.firebasedatabase.app'
HOTE_COMPTES = 'identitytoolkit.googleapis.com'
EMU_BASE, EMU_COMPTES = os.environ.get('FIREBASE_DATABASE_EMULATOR_HOST'), os.environ.get('FIREBASE_AUTH_EMULATOR_HOST')
ESPACE = os.environ.get('GCLOUD_PROJECT', 'demo-bullingo') + '-default-rtdb'
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}


class Services:
    def __init__(s):
        s.profils, s.comptes, s.flux, s.courriels, s.ecritures, s.en_ligne, s.reel = {}, {}, [], [], 0, True, bool(EMU_BASE)
        s.google = {}  # jeton -> adresse, pour la connexion Google
        d = tempfile.mkdtemp()
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=essai', '-keyout', d + '/k', '-out', d + '/c'], check=True, capture_output=True)
        s.srv = ThreadingHTTPServer(('127.0.0.1', 0), type('H', (Reponse,), {'S': s}))
        s.srv.daemon_threads = True
        c = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); c.load_cert_chain(d + '/c', d + '/k')
        s.srv.socket = c.wrap_socket(s.srv.socket, server_side=True, do_handshake_on_connect=False)
        threading.Thread(target=s.srv.serve_forever, daemon=True).start()
        if s.reel: s.vide()

    def options_chrome(s):
        p = s.srv.server_port
        return ['--no-proxy-server', '--ignore-certificate-errors', f'--host-resolver-rules=MAP {HOTE_BASE}:443 127.0.0.1:{p}, MAP {HOTE_COMPTES}:443 127.0.0.1:{p}']

    def admin(s, methode, chemin, corps=None):
        """Accès administrateur, seulement sur l'émulateur."""
        c = http.client.HTTPConnection(EMU_BASE); c.request(methode, f'{chemin}?ns={ESPACE}', corps, {'Authorization': 'Bearer owner'})
        return json.loads(c.getresponse().read() or 'null')

    def vide(s):
        s.profils.clear()
        if s.reel:
            s.admin('DELETE', '/.json')
            c = http.client.HTTPConnection(EMU_COMPTES); c.request('DELETE', f"/emulator/v1/projects/{os.environ['GCLOUD_PROJECT']}/accounts", headers={'Authorization': 'Bearer owner'}); c.getresponse().read()

    def contenu(s, code):
        """Ce que la base contient vraiment."""
        return (s.admin('GET', f'/familles/{code}/profils.json') if s.reel else s.profils) or {}


class Reponse(BaseHTTPRequestHandler):
    S = None
    protocol_version = 'HTTP/1.1'

    def handle(s):
        try: super().handle()
        except OSError: pass  # l'appareil est parti

    def log_message(s, *a): pass

    def rend(s, code, o):
        b = o if isinstance(o, bytes) else json.dumps(o).encode()
        s.send_response(code)
        for k, v in {**CORS, 'Content-Type': 'application/json', 'Content-Length': str(len(b))}.items(): s.send_header(k, v)
        s.end_headers(); s.wfile.write(b)

    def traite(s):
        n = int(s.headers.get('Content-Length') or 0); corps = s.rfile.read(n) if n else b''
        if not s.S.en_ligne: s.close_connection = True; s.connection.close(); return
        if s.command == 'OPTIONS': return s.rend(200, {})
        if s.headers['Host'].startswith(HOTE_COMPTES): return s.compte(corps)
        if s.command == 'PUT': s.S.ecritures += 1
        if s.S.reel: return s.relaie(EMU_BASE, s.path + ('&' if '?' in s.path else '?') + 'ns=' + ESPACE, corps)
        s.base(corps)
    do_GET = do_PUT = do_POST = do_DELETE = do_PATCH = do_OPTIONS = traite

    def relaie(s, hote, chemin, corps):
        c = http.client.HTTPConnection(hote)
        c.request(s.command, chemin, corps or None, {k: v for k, v in s.headers.items() if k.lower() in ('accept', 'content-type', 'x-firebase-locale')})
        r = c.getresponse()
        if 'event-stream' not in r.headers.get('Content-Type', ''): return s.rend(r.status, r.read())
        s.debut_flux()
        try:
            while s.S.en_ligne and (b := r.read1(65536)): s.wfile.write(b); s.wfile.flush()
        except OSError: pass
        s.close_connection = True

    def debut_flux(s):
        s.send_response(200)
        for k, v in {**CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'close'}.items(): s.send_header(k, v)
        s.end_headers()

    def base(s, corps):
        m = re.match(r'/familles/([\w-]+)/profils(?:/([\w-]+))?\.json', s.path)
        if not m: return s.rend(401, {'error': 'Permission denied'})
        if s.command == 'PUT':
            v = json.loads(corps)
            if not m[2] or set(v or {}) != {'rev', 'e'} or not re.fullmatch(r'v1\.[A-Za-z0-9+/]+=*', v['e']): return s.rend(401, {'error': 'Permission denied'})
            s.S.profils[m[2]] = v
            for q in list(s.S.flux): q.put({'path': '/' + m[2], 'data': v})
            return s.rend(204 if 'silent' in s.path else 200, b'')
        if 'event-stream' not in s.headers.get('Accept', ''): return s.rend(200, s.S.profils or None)
        q = queue.Queue(); s.S.flux.append(q); q.put({'path': '/', 'data': dict(s.S.profils) or None}); s.debut_flux()
        try:
            while True:
                try: x = q.get(timeout=.3)
                except queue.Empty:
                    if s.S.en_ligne: continue
                    break
                s.wfile.write(f'event: put\ndata: {json.dumps(x)}\n\n'.encode()); s.wfile.flush()
        except OSError: pass
        s.S.flux.remove(q); s.close_connection = True

    def compte(s, corps):
        a, d, C = re.search(r'accounts:(\w+)', s.path)[1], json.loads(corps), s.S.comptes
        if a == 'sendOobCode': s.S.courriels.append((d.get('email'), s.headers.get('X-Firebase-Locale')))
        if a == 'lookup' and d.get('idToken') in s.S.google:
            m = s.S.google[d['idToken']]
            return s.rend(200, {'users': [{'localId': 'google' + str(abs(hash(m)))[:12], 'email': m}]})
        if s.S.reel: return s.relaie(EMU_COMPTES, '/' + HOTE_COMPTES + s.path, corps)
        ko, m = (lambda t: s.rend(400, {'error': {'message': t}})), d.get('email')
        if a == 'signUp':
            if m in C: return ko('EMAIL_EXISTS')
            C[m] = [d['password'], 'uid%09d' % len(C)]; return s.rend(200, {'localId': C[m][1]})
        if a == 'signInWithPassword':
            if m not in C or C[m][0] != d['password']: return ko('INVALID_LOGIN_CREDENTIALS')
            return s.rend(200, {'localId': C[m][1]})
        s.rend(200, {'email': m})

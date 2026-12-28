"""Lancement local autonome, sans dépendance ni service distant obligatoire."""
import functools
import http.server
import os
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent


def main():
    with tempfile.TemporaryDirectory(prefix='keskidi-') as tmp:
        dist = pathlib.Path(tmp) / 'dist'
        public = dist / 'web/public'
        env = dict(os.environ, KESKIDI_DIST=str(dist))
        subprocess.run([sys.executable, 'outils/construire.py'], cwd=ROOT, env=env, check=True)
        if '--leger' not in sys.argv:
            subprocess.run([sys.executable, 'outils/voix.py', str(public / 'voix2')],
                           cwd=ROOT, env=dict(env, VOIX_CACHE=tmp), check=True)
        else:
            with (public / 'config.js').open('a') as f:
                f.write('window.voixAppareil=true;\n')
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(public))
        with http.server.ThreadingHTTPServer(('127.0.0.1', 8765), handler) as server:
            print('Ouvre http://127.0.0.1:8765/ dans ton navigateur. Ctrl+C pour arrêter.', flush=True)
            server.serve_forever()


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        pass

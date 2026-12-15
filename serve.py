# Local test server with correct file types (Windows can serve .js as text/plain, which breaks the 3D viewer).
import http.server, socketserver, mimetypes
mimetypes.add_type('text/javascript', '.js')
mimetypes.add_type('model/gltf-binary', '.glb')
mimetypes.add_type('application/json', '.json')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json'}
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', 8000), H) as s:
    print('Open http://localhost:8000  (Ctrl+C to stop)')
    s.serve_forever()

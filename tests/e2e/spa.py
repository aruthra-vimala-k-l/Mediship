import http.server, os, sys
root=sys.argv[1]; port=int(sys.argv[2])
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def do_GET(s):
        p=s.translate_path(s.path)
        if not os.path.isfile(p): s.path='/index.html'
        return super().do_GET()
    def log_message(*a): pass
http.server.ThreadingHTTPServer(('',port),H).serve_forever()

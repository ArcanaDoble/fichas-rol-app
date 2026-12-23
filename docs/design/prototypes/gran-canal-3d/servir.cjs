const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const prototype=__dirname,root=path.resolve(prototype,'../../../..'),three=path.join(root,'node_modules','three');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
http.createServer((req,res)=>{
 let file; let url;
 try{url=new URL(req.url,'http://127.0.0.1').pathname;}catch{res.writeHead(400).end();return;}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
 if(url==='/'||url==='/index.html'||url==='/mesa.js'||url==='/mesa.css')file=path.join(prototype,url==='/'?'index.html':url.slice(1));
 else if(/^\/assets\/[\w-]+\.(webp|jpg|png)$/.test(url))file=path.join(prototype,url.slice(1));
 else if(/^\/vendor\/three\.(module|core)\.js$/.test(url))file=path.join(three,'build',path.basename(url));
 else if(url==='/vendor/BufferGeometryUtils.js')file=path.join(three,'examples','jsm','utils','BufferGeometryUtils.js');
 if(!file||!fs.existsSync(file)){res.writeHead(404).end();return;}
 const length=fs.statSync(file).size;
 res.writeHead(200,{'Content-Type':types[path.extname(file)],'Content-Length':length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
}).listen(43210,'127.0.0.1',()=>console.log('Gran Canal: http://127.0.0.1:43210/'));

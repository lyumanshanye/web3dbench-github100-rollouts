var http = require('http');
var fs = require('fs');
var path = require('path');

var root = __dirname;
var port = process.env.PORT || 3000;
var types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json'
};

http.createServer(function (request, response) {
  var urlPath = decodeURIComponent(request.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/web3dbench-github100-rollouts/editing-e60b7401795e/site/index.html';
  var filePath = path.join(root, urlPath);

  if (filePath.indexOf(root) !== 0) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.readFile(filePath, function (error, data) {
    if (error) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[path.extname(filePath)] || 'application/octet-stream'
    });
    response.end(data);
  });
}).listen(port, '0.0.0.0', function () {
  console.log('Okyp running at http://localhost:' + port + '/');
});

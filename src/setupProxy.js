const { createPatioMiddleware } = require('../services/patio-de-ceniza/server.cjs');

module.exports = app => {
  app.use(createPatioMiddleware());
  let handler;
  app.use((req, res, next) => {
    if (!req.url.startsWith('/api/canvas3d/')) return next();
    if (!handler) handler = require('../services/canvas3d/server.cjs').createHandler();
    return handler(req, res, next);
  });
};

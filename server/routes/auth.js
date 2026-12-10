const express = require('express');
const jwt = require('jsonwebtoken');
const { CODES, appErr } = require('../lib/errors');
const { SECRET } = require('../config');

const router = express.Router();
const users = [{ id: 1, username: 'admin', password: '123456' }];

router.post('/login', (req, res, next) => {
  const { username, password } = req.body || {};
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return next(appErr(CODES.BAD_PARAM, { message: '用户名或密码错误' }));

  const token = jwt.sign(
    {id: user.id, username: user.username},
    SECRET,
    {expiresIn: '2h'},
  )

  res.json({
    code: 0, message: 'ok', traceId: req.traceId,
    data: {token, username: user.username}
  })
});

module.exports = router;
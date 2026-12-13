const express = require('express');
const authCtrl = require('../controllers/auth.controller');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.post('/register', authCtrl.register);
router.post('/login', authCtrl.login);
router.post('/logout', authCtrl.logout);
router.get('/me', authRequired, authCtrl.me);
router.put('/me', authRequired, authCtrl.updateMe);

module.exports = router;

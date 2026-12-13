const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function constraintErr(e) {
  return (
    (e.code && String(e.code).includes('SQLITE_CONSTRAINT')) ||
    String(e.message).includes('UNIQUE')
  );
}

async function register(req, res, next) {
  try {
    const { username, email, password } = req.body || {};
    if (!username || !email || !password) {
      throw new AppError(400, 'username, email ve password zorunludur', 'BAD_REQUEST');
    }
    if (String(password).length < 8) {
      throw new AppError(
        400,
        'Şifre en az 8 karakter olmalıdır',
        'BAD_REQUEST'
      );
    }

    const countRow = await db.get('SELECT COUNT(*) AS c FROM users');
    const role = countRow.c === 0 ? 'admin' : 'user';

    const hashed = bcrypt.hashSync(String(password), 12);

    try {
      const info = await db.run(
        `
        INSERT INTO users (username, email, password, role)
        VALUES (@username, @email, @password, @role)
      `,
        {
          '@username': String(username),
          '@email': String(email),
          '@password': hashed,
          '@role': role
        }
      );
      const row = await db.get(
        `
        SELECT id, username, email, role, avatar, created_at FROM users WHERE id = ?
      `,
        info.lastInsertRowid
      );
      const token = signToken(row);
      ok(res, { user: row, token }, 201);
    } catch (e) {
      if (constraintErr(e)) {
        throw new AppError(409, 'Kullanıcı adı veya e-posta zaten kayıtlı', 'CONFLICT');
      }
      throw e;
    }
  } catch (e) {
    next(e);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, sifre } = req.body || {};
    const pwd =
      password != null && password !== ''
        ? password
        : sifre != null && sifre !== ''
          ? sifre
          : null;

    if (!email || pwd == null || String(pwd) === '') {
      throw new AppError(400, 'email ve şifre zorunludur', 'BAD_REQUEST');
    }

    const user = await db.get(
      `
      SELECT id, username, email, password, role, avatar, created_at
      FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
    `,
      String(email)
    );

    if (!user) {
      throw new AppError(401, 'E-posta veya şifre hatalı', 'INVALID_CREDENTIALS');
    }

    const envEmail = process.env.ADMIN_EMAIL;
    const envPass = process.env.ADMIN_SIFRE;
    const envBypass =
      envEmail &&
      envPass &&
      String(email).trim().toLowerCase() ===
        String(envEmail).trim().toLowerCase() &&
      String(pwd) === String(envPass);

    const bcryptOk = bcrypt.compareSync(String(pwd), user.password);

    if (!bcryptOk && !envBypass) {
      throw new AppError(401, 'E-posta veya şifre hatalı', 'INVALID_CREDENTIALS');
    }

    if (envBypass && !['admin', 'editor'].includes(String(user.role || ''))) {
      throw new AppError(403, 'Bu işlem için yetkiniz yok', 'FORBIDDEN');
    }

    delete user.password;
    ok(res, { user, token: signToken(user) });
  } catch (e) {
    next(e);
  }
}

async function me(req, res, next) {
  try {
    const row = await db.get(
      `
      SELECT id, username, email, role, avatar, created_at FROM users WHERE id = ?
    `,
      req.user.id
    );
    if (!row) throw new AppError(404, 'Kullanıcı bulunamadı', 'NOT_FOUND');
    ok(res, row);
  } catch (e) {
    next(e);
  }
}

async function updateMe(req, res, next) {
  try {
    const { username, email, avatar } = req.body || {};
    const named = { '@id': req.user.id };
    const fields = [];

    if (username !== undefined) {
      fields.push('username = @username');
      named['@username'] = String(username);
    }
    if (email !== undefined) {
      fields.push('email = @email');
      named['@email'] = String(email);
    }
    if (avatar !== undefined) {
      fields.push('avatar = @avatar');
      named['@avatar'] = avatar == null ? null : String(avatar);
    }
    if (!fields.length) {
      throw new AppError(400, 'Güncellenecek alan gönderilmedi', 'BAD_REQUEST');
    }

    try {
      await db.run(
        `UPDATE users SET ${fields.join(', ')} WHERE id = @id`,
        named
      );
    } catch (e) {
      if (constraintErr(e)) {
        throw new AppError(409, 'Kullanıcı adı veya e-posta kullanılıyor', 'CONFLICT');
      }
      throw e;
    }

    const row = await db.get(
      `
      SELECT id, username, email, role, avatar, created_at FROM users WHERE id = ?
    `,
      req.user.id
    );
    ok(res, row);
  } catch (e) {
    next(e);
  }
}

function logout(_req, res) {
  ok(res, { message: 'Çıkış için istemciden token\'ı silin.' });
}

module.exports = {
  register,
  login,
  me,
  updateMe,
  logout
};

const express = require('express');
const db = require('../db/database');
const { requireAuth, forbidGuest } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, forbidGuest);
const pair = '(requester_id=$1 AND recipient_id=$2 OR requester_id=$2 AND recipient_id=$1)';
const status = "CASE WHEN accepted THEN 'friends' WHEN requester_id=$1 THEN 'outgoing' ELSE 'incoming' END";

router.param('id', (req, res, next, value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 || id === req.user.id) {
    return res.status(400).json({ error: 'Укажите другого пользователя' });
  }
  req.friendPair = [req.user.id, id];
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT p.user_id, p.nickname, ${status} AS status
       FROM friendships JOIN profiles p ON p.user_id =
         CASE WHEN requester_id=$1 THEN recipient_id ELSE requester_id END
       WHERE requester_id=$1 OR recipient_id=$1 ORDER BY p.nickname`, [req.user.id]);
    res.json({ people: rows });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT ${status} AS status FROM friendships WHERE ${pair}`, req.friendPair);
    res.json({ status: rows[0]?.status || 'none' });
  } catch (err) { next(err); }
});

router.post('/:id', async (req, res, next) => {
  try {
    const result = await db.query(
      `INSERT INTO friendships (requester_id, recipient_id)
       SELECT $1, id FROM users WHERE id=$2 AND role <> 'guest'
       ON CONFLICT DO NOTHING`, req.friendPair);
    if (!result.rowCount) return res.status(409).json({ error: 'Заявка уже существует или пользователь недоступен' });
    res.status(201).json({ status: 'outgoing' });
  } catch (err) { next(err); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const result = await db.query(
      'UPDATE friendships SET accepted=TRUE WHERE requester_id=$2 AND recipient_id=$1 AND NOT accepted', req.friendPair);
    if (!result.rowCount) return res.status(409).json({ error: 'Входящей заявки больше нет' });
    res.json({ status: 'friends' });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    // Устаревшая кнопка отмены заявки не должна удалить уже принятую дружбу.
    const expected = req.query.status;
    if (!['incoming', 'outgoing', 'friends'].includes(expected)) return res.status(400).json({ error: 'Укажите состояние заявки' });
    const result = await db.query(`DELETE FROM friendships WHERE ${pair} AND (${status})=$3`, [...req.friendPair, expected]);
    if (!result.rowCount) return res.status(409).json({ error: 'Состояние заявки изменилось' });
    res.json({ status: 'none' });
  } catch (err) { next(err); }
});

module.exports = router;

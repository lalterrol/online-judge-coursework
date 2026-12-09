const mongoose = require('mongoose');
const Submission = require('../models/mongo/Submission');
const Problem = require('../models/mongoProblem');
const Contest = require('../models/mongo/Contest');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const handleError = (res, error) => {
    if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message });
    }
    console.error(error);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
};

const populate = (query) => query
    .populate('problemId', 'title difficulty')
    .populate('userId', 'email role')
    .populate('contestId', 'title');

const getAll = async (req, res) => {
    try {
        const filter = {};
        if (req.user.role !== 'admin') {
            filter.userId = req.user.id;
        }
        if (req.query.problemId && isValidId(req.query.problemId)) {
            filter.problemId = req.query.problemId;
        }
        const rows = await populate(Submission.find(filter).sort({ createdAt: -1 }));
        res.status(200).json(rows);
    } catch (error) {
        handleError(res, error);
    }
};

const getById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }
        const row = await populate(Submission.findById(req.params.id));
        if (!row) {
            return res.status(404).json({ error: 'Решение не найдено' });
        }
        const ownerId = String(row.userId.id || row.userId);
        if (req.user.role !== 'admin' && ownerId !== String(req.user.id)) {
            return res.status(403).json({ error: 'Можно смотреть только свои решения' });
        }
        res.status(200).json(row);
    } catch (error) {
        handleError(res, error);
    }
};

const create = async (req, res) => {
    try {
        const { problemId, contestId, language, source } = req.body;
        if (!isValidId(problemId)) {
            return res.status(400).json({ error: 'Некорректная задача' });
        }
        if (!source || !String(source).trim()) {
            return res.status(400).json({ error: 'Текст решения обязателен' });
        }

        const problem = await Problem.findById(problemId);
        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        let contest = null;
        if (contestId) {
            if (!isValidId(contestId)) {
                return res.status(400).json({ error: 'Некорректная олимпиада' });
            }
            contest = await Contest.findById(contestId);
            if (!contest) {
                return res.status(404).json({ error: 'Олимпиада не найдена' });
            }
            const linked = contest.problemIds.some((id) => String(id) === String(problemId));
            if (!linked) {
                return res.status(400).json({ error: 'Этой задачи нет в выбранной олимпиаде' });
            }
        }

        const row = await Submission.create({
            userId: req.user.id,
            problemId,
            contestId: contest ? contest.id : null,
            language: language || 'python',
            source: String(source),
            status: 'pending'
        });
        const full = await populate(Submission.findById(row.id));
        res.status(201).json(full);
    } catch (error) {
        handleError(res, error);
    }
};

const update = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }
        const row = await Submission.findById(req.params.id);
        if (!row) {
            return res.status(404).json({ error: 'Решение не найдено' });
        }

        const isAdmin = req.user.role === 'admin';
        const isOwner = String(row.userId) === String(req.user.id);

        if (isAdmin && req.body.status) {
            if (!['pending', 'accepted', 'rejected'].includes(req.body.status)) {
                return res.status(400).json({ error: 'Некорректный статус' });
            }
            row.status = req.body.status;
            if (req.body.comment !== undefined) {
                row.comment = String(req.body.comment);
            }
        } else if (isOwner) {
            if (row.status !== 'pending') {
                return res.status(400).json({ error: 'Проверенное решение менять нельзя' });
            }
            if (!req.body.source || !String(req.body.source).trim()) {
                return res.status(400).json({ error: 'Текст решения обязателен' });
            }
            row.source = String(req.body.source);
            if (req.body.language) {
                row.language = req.body.language;
            }
        } else {
            return res.status(403).json({ error: 'Недостаточно прав' });
        }

        await row.save();
        const full = await populate(Submission.findById(row.id));
        res.status(200).json(full);
    } catch (error) {
        handleError(res, error);
    }
};

const remove = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }
        const row = await Submission.findById(req.params.id);
        if (!row) {
            return res.status(404).json({ error: 'Решение не найдено' });
        }
        const isAdmin = req.user.role === 'admin';
        const isOwner = String(row.userId) === String(req.user.id);
        if (!isAdmin && !isOwner) {
            return res.status(403).json({ error: 'Недостаточно прав' });
        }
        await row.deleteOne();
        res.status(200).json({ message: 'Решение удалено', id: row.id });
    } catch (error) {
        handleError(res, error);
    }
};

module.exports = { getAll, getById, create, update, remove };

const mongoose = require('mongoose');
const Contest = require('../models/mongo/Contest');
const Problem = require('../models/mongoProblem');

const isValidId = (id) => typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);

const handleError = (res, error) => {
    if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message });
    }
    console.error(error);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
};

const getAll = async (req, res) => {
    try {
        const contests = await Contest.find().sort({ startsAt: -1 }).populate('problemIds', 'title difficulty points');
        res.status(200).json(contests);
    } catch (error) {
        handleError(res, error);
    }
};

const getById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }
        const contest = await Contest.findById(req.params.id).populate('problemIds', 'title difficulty points');
        if (!contest) {
            return res.status(404).json({ error: 'Олимпиада не найдена' });
        }
        res.status(200).json(contest);
    } catch (error) {
        handleError(res, error);
    }
};

const readBody = (body) => {
    const title = body.title && String(body.title).trim();
    const description = body.description && String(body.description).trim();
    const startsAt = body.startsAt ? new Date(body.startsAt) : null;
    const endsAt = body.endsAt ? new Date(body.endsAt) : null;
    const problemIds = body.problemIds === undefined ? [] : body.problemIds;
    return { title, description, startsAt, endsAt, problemIds };
};

const validate = async ({ title, description, startsAt, endsAt, problemIds }) => {
    if (!title || !description) {
        return 'Название и описание обязательны';
    }
    if (!startsAt || !endsAt || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
        return 'Укажите дату начала и дату окончания';
    }
    if (endsAt <= startsAt) {
        return 'Окончание должно быть позже начала';
    }
    if (!Array.isArray(problemIds) || problemIds.some((id) => !isValidId(id))) {
        return 'Укажите корректные идентификаторы задач';
    }
    const uniqueIds = [...new Set(problemIds.map((id) => id.toLowerCase()))];
    if (uniqueIds.length && await Problem.countDocuments({ _id: { $in: uniqueIds } }) !== uniqueIds.length) {
        return 'В составе олимпиады есть несуществующие задачи';
    }
    return '';
};

const create = async (req, res) => {
    try {
        const payload = readBody(req.body);
        const errorText = await validate(payload);
        if (errorText) {
            return res.status(400).json({ error: errorText });
        }
        const contest = await Contest.create(payload);
        const full = await Contest.findById(contest.id).populate('problemIds', 'title difficulty points');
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
        const payload = readBody(req.body);
        const errorText = await validate(payload);
        if (errorText) {
            return res.status(400).json({ error: errorText });
        }
        const contest = await Contest.findByIdAndUpdate(req.params.id, payload, {
            new: true,
            runValidators: true
        }).populate('problemIds', 'title difficulty points');
        if (!contest) {
            return res.status(404).json({ error: 'Олимпиада не найдена' });
        }
        res.status(200).json(contest);
    } catch (error) {
        handleError(res, error);
    }
};

const remove = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }
        const contest = await Contest.findByIdAndDelete(req.params.id);
        if (!contest) {
            return res.status(404).json({ error: 'Олимпиада не найдена' });
        }
        res.status(200).json({ message: 'Олимпиада удалена', id: contest.id });
    } catch (error) {
        handleError(res, error);
    }
};

module.exports = { getAll, getById, create, update, remove };

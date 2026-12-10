const mongoose = require('mongoose');
const Problem = require('../models/mongoProblem');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const publicProblem = (problem) => ({
    ...problem.toJSON(),
    tests: problem.getSampleTests()
});

const handleError = (res, error) => {
    if (error.name === 'ValidationError') {
        return res.status(400).json({ error: error.message });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ error: 'Некорректный идентификатор' });
    }
    console.error(error);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
};

const getAllProblems = async (req, res) => {
    try {
        const { search, tag } = req.query;
        const filter = {};

        if (search && String(search).trim()) {
            const value = String(search).trim();
            filter.$or = [
                { title: { $regex: value, $options: 'i' } },
                { description: { $regex: value, $options: 'i' } }
            ];
        }

        if (tag && String(tag).trim()) {
            filter.tags = String(tag).trim();
        }

        const problems = await Problem.find(filter).sort({ createdAt: 1 });
        res.status(200).json(problems.map(publicProblem));
    } catch (error) {
        handleError(res, error);
    }
};

const getProblemById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const problem = await Problem.findById(id);
        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(publicProblem(problem));
    } catch (error) {
        handleError(res, error);
    }
};

const createProblem = async (req, res) => {
    try {
        const { title, description, difficulty, points, limits, tags, tests } = req.body;

        if (!title || !description) {
            return res.status(400).json({ error: 'Название и описание задачи обязательны' });
        }

        const problem = await Problem.create({
            title,
            description,
            difficulty,
            points,
            limits,
            tags,
            tests
        });

        res.status(201).json(publicProblem(problem));
    } catch (error) {
        handleError(res, error);
    }
};

const updateProblem = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const { title, description, difficulty, points, limits, tags, tests } = req.body;
        const payload = { title, description, difficulty, points, limits, tags, tests };

        Object.keys(payload).forEach((key) => {
            if (payload[key] === undefined) {
                delete payload[key];
            }
        });

        const problem = await Problem.findByIdAndUpdate(id, payload, {
            new: true,
            runValidators: true
        });

        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(publicProblem(problem));
    } catch (error) {
        handleError(res, error);
    }
};

const deleteProblem = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const deleted = await Problem.findByIdAndDelete(id);
        if (!deleted) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(deleted);
    } catch (error) {
        handleError(res, error);
    }
};

const addTest = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const { input, output, points, isSample } = req.body;
        if (!input || !output) {
            return res.status(400).json({ error: 'Поля input и output обязательны' });
        }

        const problem = await Problem.findByIdAndUpdate(
            id,
            { $push: { tests: { input, output, points, isSample } } },
            { new: true, runValidators: true }
        );

        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(201).json(problem);
    } catch (error) {
        handleError(res, error);
    }
};

const incrementTestPoints = async (req, res) => {
    try {
        const { id, testId } = req.params;
        if (!isValidId(id) || !isValidId(testId)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const amount = Number(req.body.amount);
        const delta = Number.isFinite(amount) && amount !== 0 ? amount : 1;

        const problem = await Problem.findOneAndUpdate(
            { _id: id, 'tests._id': testId },
            { $inc: { 'tests.$.points': delta } },
            { new: true, runValidators: true }
        );

        if (!problem) {
            return res.status(404).json({ error: 'Задача или тест не найдены' });
        }

        res.status(200).json(problem);
    } catch (error) {
        handleError(res, error);
    }
};

const deleteTest = async (req, res) => {
    try {
        const { id, testId } = req.params;
        if (!isValidId(id) || !isValidId(testId)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const problem = await Problem.findByIdAndUpdate(
            id,
            { $pull: { tests: { _id: testId } } },
            { new: true }
        );

        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(problem);
    } catch (error) {
        handleError(res, error);
    }
};

const addTag = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const tag = req.body.tag && String(req.body.tag).trim();
        if (!tag) {
            return res.status(400).json({ error: 'Поле tag обязательно' });
        }

        const problem = await Problem.findByIdAndUpdate(
            id,
            { $addToSet: { tags: tag } },
            { new: true }
        );

        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(problem);
    } catch (error) {
        handleError(res, error);
    }
};

const readTests = (includeHidden) => async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidId(id)) {
            return res.status(400).json({ error: 'Некорректный идентификатор' });
        }

        const problem = await Problem.findById(id);
        if (!problem) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }

        res.status(200).json(includeHidden ? problem.tests : problem.getSampleTests());
    } catch (error) {
        handleError(res, error);
    }
};
const getSampleTests = readTests(false);
const getAllTests = readTests(true);

const getStats = async (req, res) => {
    try {
        const stats = await Problem.aggregate([
            { $unwind: { path: '$tests', preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: '$difficulty',
                    problems: { $addToSet: '$_id' },
                    tests: { $sum: { $cond: [{ $ifNull: ['$tests._id', false] }, 1, 0] } },
                    avgPoints: { $avg: '$points' }
                }
            },
            {
                $project: {
                    _id: 0,
                    difficulty: '$_id',
                    problems: { $size: '$problems' },
                    tests: 1,
                    avgPoints: { $round: ['$avgPoints', 1] }
                }
            },
            { $sort: { difficulty: 1 } }
        ]);

        res.status(200).json(stats);
    } catch (error) {
        handleError(res, error);
    }
};

module.exports = {
    getAllProblems,
    getProblemById,
    createProblem,
    updateProblem,
    deleteProblem,
    addTest,
    incrementTestPoints,
    deleteTest,
    addTag,
    getSampleTests,
    getAllTests,
    getStats
};

require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/mongo/User');
const Problem = require('../models/mongoProblem');
const Contest = require('../models/mongo/Contest');
const Submission = require('../models/mongo/Submission');

const seed = async () => {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    await mongoose.connect(uri);

    await Promise.all([
        User.deleteMany({}),
        Problem.deleteMany({}),
        Contest.deleteMany({}),
        Submission.deleteMany({})
    ]);

    const admin = await User.create({
        email: 'admin@judge.local',
        passwordHash: await bcrypt.hash('Admin12345', 10),
        role: 'admin'
    });
    const user = await User.create({
        email: 'user@judge.local',
        passwordHash: await bcrypt.hash('User12345', 10),
        role: 'user'
    });

    const problems = await Problem.create([
        {
            title: 'Сумма двух чисел',
            description: 'Даны два целых числа a и b. Выведите их сумму.',
            difficulty: 'easy',
            points: 50,
            limits: { time: 1, memory: 256 },
            tags: ['математика'],
            tests: [
                { input: '2 3', output: '5', points: 10, isSample: true },
                { input: '-1 1', output: '0', points: 20, isSample: false }
            ]
        },
        {
            title: 'Кратчайший путь',
            description: 'В неориентированном графе найдите длину кратчайшего пути между вершинами s и t. Если пути нет, выведите -1.',
            difficulty: 'medium',
            points: 100,
            limits: { time: 2, memory: 256 },
            tags: ['графы'],
            tests: [
                { input: '1 4', output: '1', points: 25, isSample: true }
            ]
        },
        {
            title: 'Правильные скобки',
            description: 'Дана строка из скобок ()[]{}. Определите, является ли она правильной скобочной последовательностью.',
            difficulty: 'hard',
            points: 150,
            limits: { time: 1, memory: 256 },
            tags: ['стек'],
            tests: [
                { input: '()[]', output: 'YES', points: 30, isSample: true }
            ]
        }
    ]);

    const contest = await Contest.create({
        title: 'Зимний тур',
        description: 'Короткий тур для кружка: две задачи на ввод и графы.',
        startsAt: new Date('2026-12-10T10:00:00'),
        endsAt: new Date('2026-12-10T14:00:00'),
        problemIds: [problems[0]._id, problems[1]._id]
    });

    await Submission.create({
        userId: user._id,
        problemId: problems[0]._id,
        contestId: contest._id,
        language: 'python',
        source: 'a, b = map(int, input().split())\nprint(a + b)\n',
        status: 'pending'
    });

    console.log(`seed: admin ${admin.email}, user ${user.email}, tasks ${problems.length}`);
    await mongoose.disconnect();
};

seed().catch((error) => {
    console.error(error);
    process.exit(1);
});

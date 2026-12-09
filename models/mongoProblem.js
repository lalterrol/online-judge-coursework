const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema({
    input: { type: String, required: true },
    output: { type: String, required: true },
    points: { type: Number, default: 1, min: 0 },
    isSample: { type: Boolean, default: false }
});

const limitsSchema = new mongoose.Schema({
    time: { type: Number, default: 1 },
    memory: { type: Number, default: 256 }
}, { _id: false });

const problemSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    points: { type: Number, default: 100 },
    limits: { type: limitsSchema, default: () => ({}) },
    tags: { type: [String], default: [] },
    tests: { type: [testCaseSchema], default: [] }
}, { timestamps: true });

problemSchema.index({ title: 1 });
problemSchema.index({ tags: 1 });

problemSchema.methods.getSampleTests = function () {
    return this.tests.filter((test) => test.isSample);
};

problemSchema.statics.findByTag = function (tag) {
    return this.find({ tags: tag }).sort({ title: 1 });
};

problemSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
        ret.id = String(ret._id);
        return ret;
    }
});

module.exports = mongoose.model('Problem', problemSchema, 'oj_problems');

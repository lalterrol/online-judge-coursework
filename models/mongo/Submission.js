const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    contestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest', default: null },
    language: {
        type: String,
        enum: ['python', 'cpp', 'java'],
        default: 'python'
    },
    source: { type: String, required: true, maxlength: 20000 },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending'
    },
    comment: { type: String, default: '' }
}, { timestamps: true });

submissionSchema.index({ userId: 1, createdAt: -1 });

submissionSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
    }
});

module.exports = mongoose.model('Submission', submissionSchema, 'submissions');

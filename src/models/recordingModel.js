import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
    },
    author: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    timestamp: {
      type: Number, // ⏱ optional: seconds in video
    },
  },
  { timestamps: true }
);

const RecordingSchema = new mongoose.Schema(
  {
    // 🔗 Owner of this recording
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // 🔑 Session identity
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // ⏱ Timing
    startTime: {
      type: Number,
      required: true,
    },

    endTime: {
      type: Number,
      required: true,
    },

    processedAt: {
      type: Date,
    },

    // 🌐 Context
    url: {
      type: String,
      required: true,
    },

    viewport: {
      width: Number,
      height: Number,
    },

    // 🧠 Raw interaction events (DO NOT over-structure)
    events: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    // 🎥 Media
    media: {
      videoUrl: String,
      audioUrl: String,
    },


    status: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending',
    },

    feedback: [feedbackSchema],

  },
  {
    timestamps: true, // adds createdAt & updatedAt
  }
);

// ⚡ Helpful virtual
RecordingSchema.virtual('duration').get(function () {
  if (!this.startTime || !this.endTime) return 0;
  return Math.max(0, this.endTime - this.startTime);
});

export default mongoose.model('Recording', RecordingSchema);

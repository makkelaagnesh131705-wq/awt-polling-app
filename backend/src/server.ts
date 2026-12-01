
import express, { Request, Response } from "express";
import cors from "cors";
import mongoose, { Schema, Document } from "mongoose";
import dotenv from "dotenv";
import { randomUUID } from "crypto";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

interface PollOption {
  id: string;
  text: string;
  votes: number;
}

interface PollDocument extends Document {
  id: string;
  question: string;
  options: PollOption[];
  createdAt: Date;
}

const optionSchema = new Schema<PollOption>(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    votes: { type: Number, default: 0 }
  },
  { _id: false }
);

const pollSchema = new Schema<PollDocument>({
  id: {
    type: String,
    required: true,
    unique: true,
    default: () => randomUUID()
  },
  question: { type: String, required: true },
  options: { type: [optionSchema], required: true },
  createdAt: { type: Date, default: Date.now }
});

const Poll = mongoose.model<PollDocument>("Poll", pollSchema);

// Check backend and database status
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "success",
    message: "Polling API is running",
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected"
  });
});

// Get all polls from MongoDB
app.get("/api/polls", async (_req: Request, res: Response) => {
  try {
    const polls = await Poll.find().sort({ createdAt: -1 });
    res.json(polls);
  } catch (error) {
    console.error("Error fetching polls:", error);
    res.status(500).json({ message: "Could not fetch polls." });
  }
});

// Create a poll and save it in MongoDB
app.post("/api/polls", async (req: Request, res: Response) => {
  try {
    const { question, options } = req.body ?? {};

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 200
    ) {
      return res.status(400).json({
        message: "Enter a valid poll question."
      });
    }

    if (
      !Array.isArray(options) ||
      options.length < 2 ||
      options.length > 6 ||
      !options.every(
        (option: unknown) =>
          typeof option === "string" &&
          option.trim().length > 0 &&
          option.trim().length <= 100
      )
    ) {
      return res.status(400).json({
        message: "Provide 2 to 6 valid poll options."
      });
    }

    const cleanOptions = options.map(
      (option: string) => option.trim()
    );

    const uniqueOptions = new Set(
      cleanOptions.map((option: string) => option.toLowerCase())
    );

    if (uniqueOptions.size !== cleanOptions.length) {
      return res.status(400).json({
        message: "Poll options must be different."
      });
    }

    const poll = await Poll.create({
      id: randomUUID(),
      question: question.trim(),
      options: cleanOptions.map((text: string) => ({
        id: randomUUID(),
        text,
        votes: 0
      }))
    });

    return res.status(201).json(poll);
  } catch (error) {
    console.error("Error creating poll:", error);
    return res.status(500).json({
      message: "Could not create poll."
    });
  }
});

// Submit a vote and save the updated count
app.post(
  "/api/polls/:id/vote",
  async (req: Request, res: Response) => {
    try {
      const poll = await Poll.findOne({ id: req.params.id });

      if (!poll) {
        return res.status(404).json({
          message: "Poll not found."
        });
      }

      const { optionId } = req.body ?? {};

      if (typeof optionId !== "string") {
        return res.status(400).json({
          message: "A valid optionId is required."
        });
      }

      const option = poll.options.find(
        (item) => item.id === optionId
      );

      if (!option) {
        return res.status(400).json({
          message: "Invalid poll option."
        });
      }

      option.votes += 1;
      await poll.save();

      return res.json(poll);
    } catch (error) {
      console.error("Error submitting vote:", error);
      return res.status(500).json({
        message: "Could not submit vote."
      });
    }
  }
);

// Start the API only after MongoDB connects
async function startServer() {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error("MONGO_URI is missing from the .env file.");
    }

    await mongoose.connect(mongoUri);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `Polling server running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start backend:", error);
    process.exit(1);
  }
}

startServer();

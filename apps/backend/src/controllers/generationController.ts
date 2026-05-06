import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Generation } from "../models/Generation.js";
import { generationQueue } from "../jobs/queue.js";
import { enforceCanGenerate } from "../middlewares/usageLimits.js";
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from "../utils/errors.js";
import { StorageService } from "../services/storage/StorageService.js";

export const createTextToImage = [
  enforceCanGenerate,
  asyncHandler(async (req, res) => {
    if (!req.auth) throw new UnauthorizedError();
    const body = z.object({ prompt: z.string().min(3).max(2000) }).parse(req.body);

    const gen = await Generation.create({
      userId: req.auth.userId,
      type: "text_to_image",
      prompt: body.prompt,
      jobId: ""
    });

    const job = await generationQueue.add(
      "text_to_image",
      { generationId: String(gen._id), userId: req.auth.userId },
      { jobId: String(gen._id) }
    );
    gen.jobId = String(job.id);
    await gen.save();

    res.status(202).json({ generationId: String(gen._id), jobId: String(job.id), status: gen.status });
  })
];

export const createTextToVideo = [
  enforceCanGenerate,
  asyncHandler(async (req, res) => {
    if (!req.auth) throw new UnauthorizedError();
    const body = z.object({ prompt: z.string().min(3).max(2000) }).parse(req.body);

    const gen = await Generation.create({
      userId: req.auth.userId,
      type: "text_to_video",
      prompt: body.prompt,
      jobId: ""
    });

    const job = await generationQueue.add(
      "text_to_video",
      { generationId: String(gen._id), userId: req.auth.userId },
      { jobId: String(gen._id) }
    );
    gen.jobId = String(job.id);
    await gen.save();

    res.status(202).json({ generationId: String(gen._id), jobId: String(job.id), status: gen.status });
  })
];

export const createImageToVideo = [
  enforceCanGenerate,
  asyncHandler(async (req, res) => {
    if (!req.auth) throw new UnauthorizedError();
    if (!req.file) throw new BadRequestError("Missing image file");
    const prompt = String((req.body?.prompt ?? "") as string);
    if (prompt.trim().length < 3) throw new BadRequestError("Prompt too short");

    const storage = new StorageService();
    const up = await storage.uploadBuffer({
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      folder: `umx/${req.auth.userId}/sources`
    });

    const gen = await Generation.create({
      userId: req.auth.userId,
      type: "image_to_video",
      prompt,
      sourceImageUrl: up.url,
      jobId: ""
    });

    const job = await generationQueue.add(
      "image_to_video",
      { generationId: String(gen._id), userId: req.auth.userId },
      { jobId: String(gen._id) }
    );
    gen.jobId = String(job.id);
    await gen.save();

    res.status(202).json({ generationId: String(gen._id), jobId: String(job.id), status: gen.status });
  })
];

export const getGeneration = asyncHandler(async (req, res) => {
  if (!req.auth) throw new UnauthorizedError();
  const id = req.params.id;
  const gen = await Generation.findById(id).lean();
  if (!gen) throw new NotFoundError("Generation not found");
  if (String(gen.userId) !== req.auth.userId) throw new ForbiddenError();
  res.json({
    generation: {
      id: String(gen._id),
      type: gen.type,
      prompt: gen.prompt,
      sourceImageUrl: gen.sourceImageUrl,
      status: gen.status,
      error: gen.error,
      resultUrl: gen.resultUrl,
      resultMimeType: gen.resultMimeType,
      createdAt: gen.createdAt,
      updatedAt: gen.updatedAt
    }
  });
});

export const listGenerations = asyncHandler(async (req, res) => {
  if (!req.auth) throw new UnauthorizedError();
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const gens = await Generation.find({ userId: req.auth.userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  res.json({
    generations: gens.map((g) => ({
      id: String(g._id),
      type: g.type,
      prompt: g.prompt,
      sourceImageUrl: g.sourceImageUrl,
      status: g.status,
      error: g.error,
      resultUrl: g.resultUrl,
      resultMimeType: g.resultMimeType,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt
    }))
  });
});


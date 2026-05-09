const { z } = require('zod');

const generateSchema = z
  .object({
    count: z.number().int().min(5).max(20),
    difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']),
    distribution: z.object({
      behavioral:  z.number().int().min(0),
      technical:   z.number().int().min(0),
      situational: z.number().int().min(0),
    }),
  })
  .refine(
    ({ count, distribution }) =>
      distribution.behavioral + distribution.technical + distribution.situational === count,
    { message: 'Distribution values must sum to count' }
  );

const answerSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(10, 'Answer must be at least 10 characters')
    .max(5000, 'Answer must not exceed 5000 characters'),
});

module.exports = { generateSchema, answerSchema };

/**
 * Request Validation Middleware (Day 11 - Security & Hardening)
 * 
 * Uses Zod for strict schema validation across request body, params, and queries:
 * - String trimming and sanitization
 * - Maximum character caps (MAX_INPUT_CHARS)
 * - Strict MongoDB 24-character hexadecimal ObjectId verification
 * - Strong email regex and password minimum length
 * - Clean, actionable error reporting without leaking internal details
 */

const { z } = require('zod');
const mongoose = require('mongoose');

// Helper to dynamically read MAX_INPUT_CHARS from env
const getMaxInputChars = () => {
  const parsed = parseInt(process.env.MAX_INPUT_CHARS, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1000;
};

// Reusable MongoDB ObjectId schema
const objectIdSchema = (paramName = 'id') =>
  z.string({
    required_error: `Parameter '${paramName}' is required`,
    invalid_type_error: `Parameter '${paramName}' must be a string`,
  }).refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: `Invalid ID format for parameter '${paramName}'`,
  });

/**
 * Higher-order middleware function to validate request against Zod schemas
 */
const validateRequest = ({ body, params, query }) => {
  return async (req, res, next) => {
    try {
      if (body) {
        req.body = await body.parseAsync(req.body);
      }
      if (params) {
        req.params = await params.parseAsync(req.params);
      }
      if (query) {
        req.query = await query.parseAsync(req.query);
      }
      next();
    } catch (err) {
      if (err instanceof z.ZodError || err.name === 'ZodError') {
        const issues = err.issues || err.errors || [];
        const errors = issues.map((e) => e.message || 'Validation error');
        const firstMessage = errors[0] || 'Validation failed';
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          error: firstMessage,
          message: firstMessage,
          errors,
          details: issues.map((e) => ({
            field: Array.isArray(e.path) ? e.path.join('.') : String(e.path || ''),
            message: e.message || '',
          })),
        });
      }
      next(err);
    }
  };
};

/**
 * 1. User Registration Schema
 */
const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(50, 'Name cannot exceed 50 characters'),
  email: z
    .string({ required_error: 'A valid email address is required' })
    .trim()
    .toLowerCase()
    .email('A valid email address is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password is required and must be at least 6 characters long'),
  preferences: z
    .object({
      theme: z.enum(['light', 'dark']).optional(),
    })
    .optional(),
});

const validateRegister = validateRequest({ body: registerSchema });

/**
 * 2. User Login Schema
 */
const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .min(1, 'Email is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

const validateLogin = validateRequest({ body: loginSchema });

/**
 * 3. User Preferences Schema (Theme toggle)
 */
const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark'], {
    errorMap: () => ({ message: "Theme must be either 'light' or 'dark'" }),
  }),
});

const validatePreferences = validateRequest({ body: preferencesSchema });

/**
 * 4. Create Conversation Schema
 */
const createConversationSchema = z
  .object({
    botSlug: z.string().trim().min(1).max(50).optional(),
    bot: z.string().trim().optional(),
    botType: z.string().trim().optional(),
    title: z.string().trim().max(100, 'Title cannot exceed 100 characters').optional(),
  })
  .passthrough();

const validateCreateConversation = validateRequest({ body: createConversationSchema });

/**
 * 5. Rename Conversation Schema
 */
const renameConversationSchema = z.object({
  title: z
    .string({ required_error: 'title is required and must be a non-empty string' })
    .trim()
    .min(1, 'title is required and must be a non-empty string')
    .max(100, 'title cannot exceed 100 characters'),
});

const validateRenameConversation = validateRequest({ body: renameConversationSchema });

/**
 * 6. Send Message Schema (POST /api/conversations/:id/messages)
 * Validates presence of text in content/message/prompt, trims it, and enforces MAX_INPUT_CHARS cap.
 */
const messageBodySchema = z
  .object({
    content: z.string().optional(),
    message: z.string().optional(),
    prompt: z.string().optional(),
    sender: z.enum(['user', 'ai', 'assistant']).optional(),
    feedback: z.any().optional(),
    metadata: z.any().optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const raw = data.content ?? data.message ?? data.prompt;
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['content'],
        message: 'Message content cannot be empty',
      });
      return;
    }

    const trimmed = raw.trim();
    const maxChars = getMaxInputChars();
    if (trimmed.length > maxChars) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['content'],
        message: `Message exceeds maximum allowed length of ${maxChars} characters (provided: ${trimmed.length})`,
      });
    }
  })
  .transform((data) => {
    const raw = data.content ?? data.message ?? data.prompt ?? '';
    const trimmed = raw.trim();
    return {
      ...data,
      content: trimmed,
      message: trimmed,
    };
  });

const validateMessage = validateRequest({ body: messageBodySchema });

/**
 * 7. AI Chat Query Schema (POST /api/chat)
 */
const chatQuerySchema = z
  .object({
    message: z.string().optional(),
    content: z.string().optional(),
    prompt: z.string().optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const raw = data.message ?? data.content ?? data.prompt;
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message'],
        message: 'Please provide a non-empty query (e.g. { "message": "your query" })',
      });
      return;
    }

    const trimmed = raw.trim();
    const maxChars = getMaxInputChars();
    if (trimmed.length > maxChars) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message'],
        message: `Message exceeds maximum allowed length of ${maxChars} characters (provided: ${trimmed.length})`,
      });
    }
  })
  .transform((data) => {
    const raw = data.message ?? data.content ?? data.prompt ?? '';
    const trimmed = raw.trim();
    return {
      ...data,
      message: trimmed,
      content: trimmed,
    };
  });

const validateChatQuery = validateRequest({ body: chatQuerySchema });

/**
 * 8. AI Test Endpoint Schema (POST /api/ai/test)
 */
const aiTestSchema = z
  .object({
    botSlug: z
      .string({ required_error: 'botSlug is required and must be a non-empty string' })
      .trim()
      .min(1, 'botSlug is required and must be a non-empty string'),
    message: z
      .string({ required_error: 'message is required and must be a non-empty string' })
      .trim()
      .min(1, 'message is required and must be a non-empty string'),
  })
  .superRefine((data, ctx) => {
    const maxChars = getMaxInputChars();
    if (data.message.length > maxChars) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message'],
        message: `Message exceeds maximum allowed length of ${maxChars} characters (provided: ${data.message.length})`,
      });
    }
  });

const validateAiTestBody = validateRequest({ body: aiTestSchema });

/**
 * 9. Message Rating Schema (PATCH /api/messages/:id/rating)
 */
const ratingSchema = z.object({
  rating: z.enum(['up', 'down']).nullable().refine((val) => val === 'up' || val === 'down' || val === null, {
    message: "Rating must be 'up', 'down', or null",
  }),
});

const validateRatingBody = validateRequest({ body: ratingSchema });

/**
 * 10. Validate MongoDB ObjectId in request params
 */
const validateObjectId = (paramName = 'id') => {
  return validateRequest({
    params: z.object({
      [paramName]: objectIdSchema(paramName),
    }),
  });
};

module.exports = {
  z,
  validateRequest,
  validateRegister,
  validateLogin,
  validatePreferences,
  validateCreateConversation,
  validateRenameConversation,
  validateMessage,
  validateChatQuery,
  validateAiTestBody,
  validateRatingBody,
  validateObjectId,
  getMaxInputChars,
};

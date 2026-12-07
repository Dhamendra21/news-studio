import { z } from "zod";
import { USER_ROLES } from "./user.model.js";

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  role: z.enum(USER_ROLES.filter(role => role !== "SUPER_ADMIN"))
});
import { join } from 'path';

export const uploadDir = (): string =>
  process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');

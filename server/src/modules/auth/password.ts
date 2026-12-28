import bcrypt from 'bcryptjs';

const hashRounds = 10;
// Compared against when an email is unknown, so the response time does not reveal it.
const placeholderHash = bcrypt.hashSync('no-such-account', hashRounds);

export const hashPassword = (password: string): Promise<string> => bcrypt.hash(password, hashRounds);

export const isPasswordCorrect = async (password: string, passwordHash?: string | null): Promise<boolean> => {
  const isMatch = await bcrypt.compare(password, passwordHash ?? placeholderHash);
  return isMatch && Boolean(passwordHash);
};

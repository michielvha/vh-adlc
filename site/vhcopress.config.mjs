// Builds the vh-adlc documentation collection from the repository's docs folder.
import { isPublished, preparePage } from './scripts/docs-content.mjs';

export default {
  root: '../docs',
  output: 'public',
  filter: path => isPublished(path),
  transform: (content, { path }) => preparePage(content, path),
};

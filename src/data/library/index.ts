import type { Course } from "./build";
import { coreFrench } from "./core-french";
import { english } from "./english";
import { frenchImmersion } from "./french-immersion";
import { geography } from "./geography";
import { history } from "./history";
import { math } from "./math";
import { socialStudies } from "./social-studies";

export type { Course, Strand, Topic } from "./build";

export const libraryCourses: Course[] = [
  ...math,
  ...english,
  ...coreFrench,
  ...frenchImmersion,
  ...socialStudies,
  ...history,
  ...geography,
];

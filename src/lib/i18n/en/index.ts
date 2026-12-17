import type { Dictionary } from '../index';
import { common } from './common';
import { data } from './data';
import { workout } from './workout';
import { exercises } from './exercises';
import { plates } from './plates';
import { nutrition } from './nutrition';
import { pages } from './pages';

export const EN: Dictionary = {
  ...common,
  ...data,
  ...workout,
  ...exercises,
  ...plates,
  ...nutrition,
  ...pages,
};

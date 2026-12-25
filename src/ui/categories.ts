import type { Category } from "../core/types";
import {
  BusIcon,
  FoodIcon,
  HomeIcon,
  OtherIcon,
  PersonIcon,
  PhoneIcon,
  SchoolIcon,
  type Icon,
} from "./icons";

export const CATEGORY_STYLE: Record<Category, { icon: Icon }> = {
  Food: { icon: FoodIcon },
  Transport: { icon: BusIcon },
  School: { icon: SchoolIcon },
  "Load/Data": { icon: PhoneIcon },
  Boarding: { icon: HomeIcon },
  Personal: { icon: PersonIcon },
  Other: { icon: OtherIcon },
};

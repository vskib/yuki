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

export const CATEGORY_STYLE: Record<Category, { icon: Icon; color: string }> = {
  Food: { icon: FoodIcon, color: "#d9480f" },
  Transport: { icon: BusIcon, color: "#1c6fc4" },
  School: { icon: SchoolIcon, color: "#7440c4" },
  "Load/Data": { icon: PhoneIcon, color: "#0b7f79" },
  Boarding: { icon: HomeIcon, color: "#94620a" },
  Personal: { icon: PersonIcon, color: "#c02c72" },
  Other: { icon: OtherIcon, color: "#59607a" },
};

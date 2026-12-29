// Translation key of the dashboard's title, for an hour from 0 to 23.
export const getGreetingKey = (hour: number) => {
  if (hour < 5 || hour >= 18) return "greeting.evening";
  return hour < 12 ? "greeting.morning" : "greeting.afternoon";
};

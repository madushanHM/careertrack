export function sampleJobs(stages) {
  const date = (d, h = 10) => {
    const t = new Date();
    t.setDate(t.getDate() + d);
    t.setHours(h, 0, 0, 0);
    return t.toISOString();
  };
  const brands = [
    "Figma",
    "Stripe",
    "Notion",
    "Linear",
    "Spotify",
    "Google",
    "Airbnb",
    "Vercel",
    "Dropbox",
    "Slack",
    "GitHub",
    "Apple",
    "Uber",
    "Netflix",
    "Meta",
    "Asana",
    "Amazon",
    "Shopify",
    "Discord",
    "Adobe",
    "Pinterest",
    "Tesla",
    "Atlassian",
    "Zoom",
  ];
  return brands.map((company, i) => {
    const title = [
        "Product Designer",
        "Frontend Engineer",
        "Design Intern",
        "Software Engineer",
        "UX Designer",
        "Product Manager",
      ][i % 6],
      stage =
        stages[
          [
            2, 1, 0, 3, 1, 2, 1, 0, 5, 1, 2, 0, 1, 5, 3, 1, 1, 2, 5, 1, 4, 0, 1,
            5,
          ][i]
        ];
    return {
      id: crypto.randomUUID(),
      company,
      title,
      stage,
      salary: "",
      notes: "",
      url: "",
      location: [
        "San Francisco, CA",
        "Remote",
        "New York, NY",
        "Remote",
        "London, UK",
      ][i % 5],
      created: date(-Math.floor(i * 1.2) - 1),
      updated: date(-Math.floor(i * 1.2) - 1),
      interview:
        stage === "Interview"
          ? date(i === 0 ? 1 : i === 5 ? 3 : i, i === 5 ? 14 : 10)
          : null,
      deadline: stage === "Saved" ? date(i).slice(0, 10) : null,
    };
  });
}

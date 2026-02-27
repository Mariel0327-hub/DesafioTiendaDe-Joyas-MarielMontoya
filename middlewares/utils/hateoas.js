const hateoas = (joyas) =>
  joyas.map((j) => ({
    ...j,
    links: {
      self: `/joyas/${j.id}`,
    },
  }));

module.exports = hateoas;
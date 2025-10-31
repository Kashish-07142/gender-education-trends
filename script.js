// script.js
d3.csv("data.csv").then(function(data) {

    // Parse numeric and categorical values
    data.forEach(d => {
        d.Year = +d.Year;
        d.Value = +d.Value;
    });

    // Setup dropdowns
    const countries = [...new Set(data.map(d => d.Country))];
    const educations = [...new Set(data.map(d => d.Education_Level))];

    const countrySelect = d3.select("#countrySelect");
    const educationSelect = d3.select("#educationSelect");

    countrySelect
        .selectAll("option")
        .data(countries)
        .enter()
        .append("option")
        .text(d => d);

    educationSelect
        .selectAll("option")
        .data(educations)
        .enter()
        .append("option")
        .text(d => d);

    // Setup SVG
    const svg = d3.select("#chart")
        .append("svg")
        .attr("width", 900)
        .attr("height", 500);

    const margin = { top: 50, right: 150, bottom: 50, left: 60 },
        width = +svg.attr("width") - margin.left - margin.right,
        height = +svg.attr("height") - margin.top - margin.bottom;

    const chart = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleLinear().range([0, width]);
    const y = d3.scaleLinear().range([height, 0]);
    const color = d3.scaleOrdinal().domain(["Male", "Female"]).range(["#007bff", "#e75480"]);

    const line = d3.line()
        .x(d => x(d.Year))
        .y(d => y(d.Value))
        .curve(d3.curveMonotoneX);  // Smooth, connected line

    const xAxis = chart.append("g").attr("transform", `translate(0,${height})`);
    const yAxis = chart.append("g");

    // Function to update chart
    function update() {
        const selectedCountry = countrySelect.property("value");
        const selectedEducation = educationSelect.property("value");

        // Filter and aggregate
        const filtered = data.filter(d =>
            d.Country === selectedCountry && d.Education_Level === selectedEducation
        );

        // Aggregate by Year + Gender (average across ages)
        const grouped = d3.groups(filtered, d => `${d.Year}-${d.Gender}`)
            .map(([key, values]) => ({
                Year: d3.mean(values, v => v.Year),
                Gender: values[0].Gender,
                Value: d3.mean(values, v => v.Value)
            }));

        const nested = d3.groups(grouped, d => d.Gender);

        // Set scales
        x.domain(d3.extent(grouped, d => d.Year));
        y.domain([0, d3.max(grouped, d => d.Value)]);

        xAxis.call(d3.axisBottom(x).tickFormat(d3.format("d")));
        yAxis.call(d3.axisLeft(y));

        // Bind data
        const lines = chart.selectAll(".line-group")
            .data(nested, d => d[0]);

        // Enter
        const enterGroups = lines.enter()
            .append("g")
            .attr("class", "line-group");

        enterGroups.append("path")
            .attr("class", "line")
            .attr("fill", "none")
            .attr("stroke-width", 2.5)
            .attr("stroke", d => color(d[0]))
            .attr("d", d => line(d[1].sort((a, b) => a.Year - b.Year)));

        // Update
        lines.select(".line")
            .transition()
            .duration(1000)
            .attr("d", d => line(d[1].sort((a, b) => a.Year - b.Year)));

        // Exit
        lines.exit().remove();

        // Legend
        const legend = svg.selectAll(".legend")
            .data(["Male", "Female"]);

        const legendEnter = legend.enter()
            .append("g")
            .attr("class", "legend")
            .attr("transform", (d, i) => `translate(${width + 100},${100 + i * 30})`);

        legendEnter.append("rect")
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", d => color(d));

        legendEnter.append("text")
            .attr("x", 18)
            .attr("y", 10)
            .text(d => d)
            .style("font-size", "14px");

        legend.exit().remove();
    }

    countrySelect.on("change", update);
    educationSelect.on("change", update);

    update();
});

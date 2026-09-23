import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const FONT = { family: "inherit" };

export function LineChart({ chart, color = "#5a6b3f" }) {
  if (!chart) return null;
  return (
    <Line
      data={{
        labels: chart.labels,
        datasets: chart.datasets.map((d, i) => ({
          ...d,
          borderColor: Array.isArray(d.borderColor) ? d.borderColor : [color, "#b5651d"][i % 2],
          backgroundColor: `${color}22`,
          tension: 0.35,
          fill: chart.datasets.length === 1,
        })),
      }}
      options={{
        responsive: true,
        plugins: { legend: { display: chart.datasets.length > 1, labels: { font: FONT } } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      }}
    />
  );
}

export function BarChart({ chart, color = "#b5651d" }) {
  if (!chart) return null;
  return (
    <Bar
      data={{
        labels: chart.labels,
        datasets: chart.datasets.map((d) => ({
          ...d,
          backgroundColor: color,
          borderRadius: 6,
        })),
      }}
      options={{
        responsive: true,
        plugins: { legend: { display: chart.datasets.length > 1 } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      }}
    />
  );
}

/** Pass a {label: count} map — renders a doughnut. */
export function DoughnutChart({ counts, colors }) {
  const labels = Object.keys(counts || {});
  if (labels.length === 0) return <p className="text-sm text-olive-leaf/60">No data yet.</p>;
  return (
    <Doughnut
      data={{
        labels,
        datasets: [
          {
            data: labels.map((l) => counts[l]),
            backgroundColor:
              colors || ["#5a6b3f", "#dda15e", "#bc6c25", "#dc3232", "#606c38", "#7a8a4a"],
            borderWidth: 2,
            borderColor: "#fff",
          },
        ],
      }}
      options={{ responsive: true, plugins: { legend: { position: "bottom", labels: { font: FONT } } } }}
    />
  );
}

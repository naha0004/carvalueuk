"use client"

interface SavedCar {
  id: string
  make: string
  model: string
  year: string
  mileage: number
  estimatedValue: number
  askingPrice?: number
  dealScore: number
  fuelType: string
  transmission: string
}

interface ComparisonViewProps {
  savedCars: SavedCar[]
  onRemove: (id: string) => void
  onClear: () => void
}

export function ComparisonView({ savedCars, onRemove, onClear }: ComparisonViewProps) {
  if (savedCars.length === 0) return null

  const cellStyle: React.CSSProperties = { padding: "8px", borderBottom: "1px solid #ddd", fontSize: "13px" }
  const thStyle: React.CSSProperties = { ...cellStyle, fontWeight: "bold", backgroundColor: "#f1f1f1", textAlign: "left" }

  return (
    <div className="w3-card" style={{ marginTop: "24px", border: "1px solid #ddd" }}>
      <div style={{ backgroundColor: "#f1f1f1", padding: "10px 16px", borderBottom: "1px solid #ddd", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b>Saved Cars ({savedCars.length}/3)</b>
        <button onClick={onClear} className="w3-button w3-white w3-border w3-small">Clear All</button>
      </div>
      <div style={{ padding: "16px", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={thStyle}>Car</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Year</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Mileage</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Est. Value</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Asking</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Diff</th>
              <th style={{ ...thStyle, textAlign: "center" }}>Score</th>
              <th style={{ ...thStyle, width: "40px" }}></th>
            </tr>
          </thead>
          <tbody>
            {savedCars.map((car) => {
              const diff = car.askingPrice ? car.askingPrice - car.estimatedValue : 0
              return (
                <tr key={car.id}>
                  <td style={cellStyle}>
                    <b>{car.make} {car.model}</b>
                    <br />
                    <small style={{ color: "#888" }}>{car.fuelType} · {car.transmission}</small>
                  </td>
                  <td style={{ ...cellStyle, textAlign: "right" }}>{car.year}</td>
                  <td style={{ ...cellStyle, textAlign: "right" }}>{car.mileage.toLocaleString()}</td>
                  <td style={{ ...cellStyle, textAlign: "right", fontWeight: "bold" }}>£{car.estimatedValue.toLocaleString()}</td>
                  <td style={{ ...cellStyle, textAlign: "right" }}>
                    {car.askingPrice ? `£${car.askingPrice.toLocaleString()}` : '-'}
                  </td>
                  <td style={{ ...cellStyle, textAlign: "right", color: diff > 0 ? "#f44336" : "#2563EB", fontWeight: "bold" }}>
                    {car.askingPrice ? `${diff > 0 ? '+' : ''}£${diff.toLocaleString()}` : '-'}
                  </td>
                  <td style={{ ...cellStyle, textAlign: "center" }}>{car.dealScore}/100</td>
                  <td style={{ ...cellStyle, textAlign: "center" }}>
                    <button
                      onClick={() => onRemove(car.id)}
                      className="w3-button w3-tiny w3-white w3-border"
                      style={{ padding: "2px 8px" }}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

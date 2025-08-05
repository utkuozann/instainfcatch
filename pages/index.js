import { useState, useRef } from "react";
import Tesseract from "tesseract.js";

export default function Home() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const linkRef = useRef(null);

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files);
    setLoading(true);
    const newResults = [];

    for (const file of files) {
      const text = await extractText(file);
      const structured = parseInstagramProfile(text);
      newResults.push(structured);
    }

    setResults((prev) => [...prev, ...newResults]);
    setLoading(false);
  };

  const extractText = async (file) => {
    const { data: { text } } = await Tesseract.recognize(file, "eng", {
      logger: (m) => console.log(m),
    });
    return text;
  };

  const parseInstagramProfile = (text) => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

    // 1. Username / profile name (first clean line)
    const profileName = lines.find(l => /^[A-Za-z0-9_.]+$/.test(l)) || lines[0];

    // 2. Followers
    const followerMatch = text.match(/([0-9,.]+[KkMm]?)\s*followers/);
    const followers = followerMatch ? followerMatch[1] : "Not found";

    // 3. Bio (after followers until Message/Email/Followed by)
    let bio = "";
    const followerIndex = lines.findIndex(l => l.toLowerCase().includes("followers"));
    if (followerIndex !== -1) {
      for (let i = followerIndex + 1; i < lines.length; i++) {
        const l = lines[i];
        if (/^followed by/i.test(l) || /message/i.test(l) || /email/i.test(l) || /following/i.test(l)) break;
        bio += l + " ";
      }
    }

    return {
      profileName: profileName || "Unknown",
      followers,
      bio: bio.trim() || "Not found"
    };
  };

  const exportCSV = () => {
    const headers = ["Profile Name", "Followers", "Bio"];
    const rows = results.map(r => [r.profileName, r.followers, `"\${r.bio.replace(/"/g, '""')}"`]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    if (linkRef.current) {
      linkRef.current.href = url;
      linkRef.current.download = "instagram_profiles.csv";
      linkRef.current.click();
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif", maxWidth: "600px", margin: "0 auto" }}>
      <h1 style={{ textAlign: "center" }}>Instagram Profile OCR</h1>
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={handleUpload}
        style={{ display: "block", margin: "20px auto", padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%" }}
      />
      {loading && <p style={{ textAlign: "center" }}>Processing images...</p>}

      {results.length > 0 && (
        <>
          <button
            onClick={exportCSV}
            style={{ display: "block", margin: "10px auto", padding: "10px 20px", background: "#0070f3", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer" }}
          >
            Export CSV
          </button>

          <div style={{ overflowX: "auto", marginTop: "20px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
              <thead style={{ background: "#f3f3f3" }}>
                <tr>
                  <th style={thStyle}>Profile Name</th>
                  <th style={thStyle}>Followers</th>
                  <th style={thStyle}>Bio</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td style={tdStyle}>{r.profileName}</td>
                    <td style={tdStyle}>{r.followers}</td>
                    <td style={tdStyle}>{r.bio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <a ref={linkRef} style={{ display: "none" }}>Download</a>
    </div>
  );
}

const thStyle = { border: "1px solid #ddd", padding: "8px", textAlign: "left" };
const tdStyle = { border: "1px solid #ddd", padding: "8px", verticalAlign: "top" };

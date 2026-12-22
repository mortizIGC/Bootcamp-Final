import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import LoadingModal from "../components/LoadingModal";
import { digitizeLogbooks } from "../api/client";
import { useLogbooks } from "../context/LogbookContext";

const ACCEPTED = ["application/pdf"];

export default function UploadPage() {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const { addPending } = useLogbooks();
  const navigate = useNavigate();

  // only one logbook at a time: as soon as it is chosen, the AI starts reading it
  async function pickFile(list) {
    const file = list[0];
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError("Only PDF files are accepted.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const results = await digitizeLogbooks([file]);
      addPending(results, [file]);
      navigate("/review");
    } catch (err) {
      setError(`The logbook could not be read: ${err.message}. Please try again.`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Upload Logbook"
        description="Upload the scanned PDF of the paper logbook. The AI reads the handwriting and fills in the digital version."
      />

      <div className="card">
        <div className="instructions">
          <h2 className="instructions-title">
            <Icon name="info" /> Instructions
          </h2>
          <ol className="instructions-steps">
            <li>Scan the logbook page as a PDF.</li>
            <li>Upload it. The AI starts reading it right away.</li>
            <li>Go to <strong>Review &amp; Save</strong>, compare the digital logbook with the scan and correct any value.</li>
            <li>Save it. Every saved logbook appears in the <strong>Logbook History</strong>.</li>
          </ol>
        </div>

        <label className="field-label" htmlFor="file-input">Logbook page</label>
        <input
          ref={inputRef}
          id="file-input"
          type="file"
          accept=".pdf,application/pdf"
          className="visually-hidden"
          onChange={(e) => {
            pickFile(e.target.files);
            e.target.value = "";
          }}
        />
        <label
          htmlFor="file-input"
          className={`dropzone${dragging ? " dropzone--active" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files);
          }}
        >
          <Icon name="cloud_upload" className="dropzone-icon" />
          <span className="dropzone-title">Drag and drop the logbook to upload</span>
          <span className="btn btn--small">Or choose file</span>
        </label>

        {error && (
          <p className="alert alert--error">
            <Icon name="error" /> {error}
          </p>
        )}

      </div>

      <LoadingModal open={loading} title="Reading the logbook" text="The AI is reading the handwriting. This can take a few seconds." />
    </div>
  );
}
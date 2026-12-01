
import React, { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api/polls";

function App() {
  const [polls, setPolls] = useState([]);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [selected, setSelected] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadPolls() {
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error("Unable to load polls.");
      setPolls(await response.json());
      setError("");
    } catch {
      setError("Backend is not running. Start the backend on port 5000.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPolls();
  }, []);

  function changeOption(index, value) {
    setOptions(old => old.map((item, i) => i === index ? value : item));
  }

  async function createPoll(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    const cleanQuestion = question.trim();
    const cleanOptions = options.map(o => o.trim());

    if (!cleanQuestion || cleanOptions.some(o => !o)) {
      setError("Please fill in the question and every option.");
      return;
    }

    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: cleanQuestion,
          options: cleanOptions
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not create poll.");

      setPolls(old => [data, ...old]);
      setQuestion("");
      setOptions(["", ""]);
      setMessage("Poll created successfully!");
    } catch (err) {
      setError(err.message);
    }
  }

  async function vote(pollId) {
    if (!selected[pollId]) {
      setError("Select an answer before voting.");
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/${pollId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId: selected[pollId] })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Vote failed.");

      setPolls(old => old.map(p => p.id === pollId ? data : p));
      setSelected(old => ({ ...old, [pollId]: "" }));
      setMessage("Your vote has been recorded!");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app">
      <header className="navbar">
        <a className="logo" href="#home">Poll<span>Point.</span></a>
        <nav>
          <a href="#home">Home</a>
          <a href="#create">Create Poll</a>
          <a href="#polls">View Polls</a>
        </nav>
      </header>

      <section className="hero" id="home">
        <p className="eyebrow">YOUR VOICE MATTERS</p>
        <h1>Ask. Vote. <span>Decide.</span></h1>
        <p>Create polls, share opinions and discover what everyone thinks.</p>
        <a className="hero-btn" href="#create">Create a Poll</a>
      </section>

      <main className="container">
        <section id="create" className="section">
          <p className="eyebrow">START A CONVERSATION</p>
          <h2>Create a New Poll</h2>
          <p className="subtitle">Enter a question and add answer options.</p>

          <form className="create-form" onSubmit={createPoll}>
            <label htmlFor="question">Poll question</label>
            <input
              id="question"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              maxLength={200}
              placeholder="Which programming language do you prefer?"
              required
            />

            <label>Answer options</label>
            {options.map((option, index) => (
              <div className="option-row" key={index}>
                <input
                  value={option}
                  onChange={e => changeOption(index, e.target.value)}
                  maxLength={100}
                  placeholder={`Option ${index + 1}`}
                  required
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => setOptions(old => old.filter((_, i) => i !== index))}
                  >×</button>
                )}
              </div>
            ))}

            <div className="form-actions">
              <button
                type="button"
                className="secondary-btn"
                disabled={options.length >= 6}
                onClick={() => setOptions(old => [...old, ""])}
              >+ Add Option</button>
              <button type="submit" className="primary-btn">Create Poll</button>
            </div>
          </form>
        </section>

        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}

        <section id="polls" className="section">
          <p className="eyebrow">COMMUNITY VOICES</p>
          <h2>Explore Polls</h2>
          <p className="subtitle">Select an answer and submit your vote.</p>

          {loading ? (
            <p className="empty">Loading polls...</p>
          ) : polls.length === 0 ? (
            <p className="empty">No polls yet. Create the first one!</p>
          ) : (
            <div className="poll-grid">
              {polls.map(poll => {
                const total = poll.options.reduce((sum, o) => sum + o.votes, 0);

                return (
                  <article className="poll-card" key={poll.id}>
                    <div className="poll-meta">
                      <span>COMMUNITY POLL</span>
                      <span>{total} votes</span>
                    </div>
                    <h3>{poll.question}</h3>

                    {poll.options.map(option => {
                      const percent = total
                        ? Math.round(option.votes / total * 100)
                        : 0;

                      return (
                        <label className="poll-option" key={option.id}>
                          <div className="answer-row">
                            <span>
                              <input
                                type="radio"
                                name={poll.id}
                                checked={selected[poll.id] === option.id}
                                onChange={() => setSelected(old => ({
                                  ...old, [poll.id]: option.id
                                }))}
                              />
                              {option.text}
                            </span>
                            <strong>{percent}%</strong>
                          </div>
                          <div className="progress">
                            <div style={{ width: `${percent}%` }} />
                          </div>
                          <small>{option.votes} votes</small>
                        </label>
                      );
                    })}

                    <button
                      className="primary-btn vote-btn"
                      disabled={!selected[poll.id]}
                      onClick={() => vote(poll.id)}
                    >Submit Vote</button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer>© 2026 PollPoint | Every opinion counts.</footer>
    </div>
  );
}

export default App;

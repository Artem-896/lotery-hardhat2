import { useState } from "react";
import { ethers } from "ethers";

const CONTRACT_ADDRESS = "ВСТАВТЕ_АДРЕСУ_КОНТРАКТУ";

const CONTRACT_ABI = [
  "function manager() view returns (address)",
  "function lastWinner() view returns (address)",
  "function lastWinnerNickname() view returns (string)",
  "function enter(string memory _nickname) payable",
  "function getBalance() view returns (uint256)",
  "function getPlayersCount() view returns (uint256)",
  "function getPlayersNicknames() view returns (string[])",
  "function pickWinner()",
];

export default function App() {
  const [account, setAccount] = useState("");
  const [nickname, setNickname] = useState("");
  const [players, setPlayers] = useState([]);
  const [balance, setBalance] = useState("0");
  const [winner, setWinner] = useState("");
  const [winnerNickname, setWinnerNickname] = useState("");
  const [entryAmount, setEntryAmount] = useState("0.1");
  const [status, setStatus] = useState("");

  async function getContract(withSigner = false) {
    if (!window.ethereum) {
      throw new Error("Встановіть MetaMask у браузері!");
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    if (withSigner) {
      const signer = await provider.getSigner();
      return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    }
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  }

  async function connectWallet() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      setAccount(accounts[0]);
      setStatus("Гаманець підключено");
      await checkBalance();
    } catch (err) {
      setStatus("Помилка підключення: " + err.message);
    }
  }

  async function checkBalance() {
    try {
      const contract = await getContract(false);
      const bal = await contract.getBalance();
      const nicknamesList = await contract.getPlayersNicknames();
      const lastAddr = await contract.lastWinner();
      const lastNick = await contract.lastWinnerNickname();

      setBalance(ethers.formatEther(bal));
      setPlayers(Array.from(nicknamesList));
      if (lastAddr !== ethers.ZeroAddress) {
        setWinner(lastAddr);
        setWinnerNickname(lastNick);
      }
      setStatus("Дані лотереї оновлено");
    } catch (err) {
      setStatus("Помилка оновлення: " + err.message);
    }
  }

  async function joinLottery() {
    if (!nickname.trim()) {
      setStatus("Введіть свій нікнейм перед участю!");
      return;
    }
    try {
      setStatus("Очікування підтвердження транзакції...");
      const contract = await getContract(true);
      const tx = await contract.enter(nickname.trim(), {
        value: ethers.parseEther(entryAmount),
      });
      await tx.wait();
      setNickname("");
      setStatus("Ви успішно приєдналися до лотереї!");
      await checkBalance();
    } catch (err) {
      setStatus("Помилка: " + (err.reason || err.message));
    }
  }

  async function pickWinner() {
    try {
      setStatus("Визначення переможця...");
      const contract = await getContract(true);
      const tx = await contract.pickWinner();
      await tx.wait();
      await checkBalance();
      setStatus("Переможця визначено, виграш відправлено!");
    } catch (err) {
      setStatus("Помилка: " + (err.reason || err.message));
    }
  }

  return (
    <div style={{ maxWidth: 500, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>Децентралізована Лотерея</h1>

      {!account ? (
        <button onClick={connectWallet} style={{ padding: "10px 16px" }}>
          Підключити MetaMask
        </button>
      ) : (
        <p><strong>Ваш акаунт:</strong> {account}</p>
      )}

      <div style={{ margin: "20px 0", padding: 16, border: "1px solid #ccc", borderRadius: 8 }}>
        <p><strong>Баланс лотереї:</strong> {balance} ETH</p>
        <p><strong>Учасники ({players.length}):</strong></p>
        {players.length > 0 ? (
          <ul>
            {players.map((nick, idx) => (
              <li key={idx}>{nick}</li>
            ))}
          </ul>
        ) : (
          <p style={{ color: "#666" }}>Поки що немає учасників</p>
        )}

        {winnerNickname && (
          <p style={{ marginTop: 12, color: "green" }}>
            <strong>Останній переможець:</strong> {winnerNickname} ({winner})
          </p>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <label>
          Ваш нікнейм:{" "}
          <input
            type="text"
            placeholder="Наприклад: Alex"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            style={{ padding: 6, width: "60%" }}
          />
        </label>

        <label>
          Ставка (ETH):{" "}
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={entryAmount}
            onChange={(e) => setEntryAmount(e.target.value)}
            style={{ width: 80, padding: 6 }}
          />
        </label>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button onClick={joinLottery} style={{ padding: "10px 16px" }}>
          Приєднатися
        </button>
        <button onClick={pickWinner} style={{ padding: "10px 16px" }}>
          Визначити переможця
        </button>
        <button onClick={checkBalance} style={{ padding: "10px 16px" }}>
          Баланс лотереї
        </button>
      </div>

      {status && <p style={{ marginTop: 20, color: "#333" }}>{status}</p>}
    </div>
  );
}
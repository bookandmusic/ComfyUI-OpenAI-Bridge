export const styles = `
  .oaiw-overlay {
    position: fixed;
    inset: 0;
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(8, 10, 12, 0.58);
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .oaiw-modal {
    width: min(920px, 94vw);
    max-height: 90vh;
    overflow: auto;
    color: #e8edf2;
    background: #171b20;
    border: 1px solid #313943;
    border-radius: 8px;
    box-shadow: 0 24px 80px rgba(0, 0, 0, 0.48);
  }
  .oaiw-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 18px 20px;
    background: #20262d;
    border-bottom: 1px solid #313943;
  }
  .oaiw-title { margin: 0 0 5px; font-size: 17px; font-weight: 650; letter-spacing: 0; }
  .oaiw-subtitle { margin: 0; max-width: 64ch; color: #aab4bf; font-size: 12px; line-height: 1.45; }
  .oaiw-close {
    width: 30px;
    height: 30px;
    border: 1px solid #3d4650;
    border-radius: 6px;
    color: #d8dee6;
    background: #171b20;
    cursor: pointer;
  }
  .oaiw-body { padding: 18px 20px 8px; }
  .oaiw-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px;
    margin-bottom: 18px;
  }
  .oaiw-field label {
    display: block;
    margin-bottom: 6px;
    color: #b8c1cc;
    font-size: 12px;
    font-weight: 600;
  }
  .oaiw-field input, .oaiw-field select, .oaiw-table input, .oaiw-table select {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #3d4650;
    border-radius: 6px;
    color: #f5f7fa;
    background: #11151a;
    padding: 8px 9px;
    font-size: 12px;
  }
  .oaiw-field input:focus, .oaiw-field select:focus, .oaiw-table input:focus, .oaiw-table select:focus {
    outline: 2px solid rgba(77, 161, 255, 0.34);
    border-color: #4da1ff;
  }
  .oaiw-field input:disabled, .oaiw-field select:disabled {
    color: #9fb0c0;
    background: #1a2027;
    cursor: not-allowed;
  }
  .oaiw-code {
    margin-top: 7px;
    color: #90a4b8;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
  }
  .oaiw-table-wrap {
    border: 1px solid #313943;
    border-radius: 8px;
    overflow: hidden;
  }
  .oaiw-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .oaiw-table th {
    padding: 9px 10px;
    color: #93a0ad;
    background: #20262d;
    border-bottom: 1px solid #313943;
    text-align: left;
    font-weight: 650;
  }
  .oaiw-table td { padding: 8px 10px; border-bottom: 1px solid #252b33; vertical-align: middle; }
  .oaiw-table tr:last-child td { border-bottom: none; }
  .oaiw-table tr.oaiw-disabled { opacity: 0.45; }
  .oaiw-node { color: #8fa0b1; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
  .oaiw-muted { margin-top: 3px; color: #8fa0b1; font-size: 11px; }
  .oaiw-model-id { color: #f5f7fa; font-weight: 650; }
  .oaiw-row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .oaiw-button-small {
    min-height: 28px;
    padding: 5px 8px;
    font-size: 11px;
  }
  .oaiw-button.oaiw-danger {
    border-color: #814343;
    color: #ffdede;
    background: #3a1f23;
  }
  .oaiw-button.oaiw-edit {
    border-color: #3a6d97;
    color: #d9efff;
    background: #17334a;
  }
  .oaiw-button.oaiw-copy {
    border-color: #5d7041;
    color: #effbdc;
    background: #26351d;
  }
  .oaiw-button.oaiw-refresh {
    border-color: #665e89;
    color: #ece7ff;
    background: #2c2942;
  }
  .oaiw-empty {
    padding: 28px 16px !important;
    color: #9fb0c0;
    text-align: center;
  }
  .oaiw-manage-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
    padding: 12px;
    border: 1px solid #313943;
    border-radius: 8px;
    background: #11151a;
  }
  .oaiw-endpoint {
    margin-top: 4px;
    color: #e8edf2;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    overflow-wrap: anywhere;
  }
  .oaiw-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px 18px;
    border-top: 1px solid #313943;
  }
  .oaiw-status { color: #9fb0c0; font-size: 12px; }
  .oaiw-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 32px;
    border: 1px solid #46515d;
    border-radius: 6px;
    color: #edf3f8;
    background: #222a33;
    padding: 7px 12px;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
  }
  .oaiw-primary { border-color: #4da1ff; background: #1267b8; }
  .oaiw-toast {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 100000;
    padding: 10px 12px;
    border-radius: 7px;
    color: #f7fbff;
    background: #20262d;
    border: 1px solid #3d4650;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.38);
    font-size: 12px;
  }
  .oaiw-toast.success { border-color: #2ea66f; }
  .oaiw-toast.error { border-color: #d65a5a; }
  .oaiw-confirm-overlay {
    position: fixed;
    inset: 0;
    z-index: 100001;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(8, 10, 12, 0.66);
  }
  .oaiw-confirm {
    width: min(420px, 92vw);
    color: #e8edf2;
    background: #171b20;
    border: 1px solid #3d4650;
    border-radius: 8px;
    box-shadow: 0 22px 70px rgba(0, 0, 0, 0.48);
    padding: 18px;
  }
  .oaiw-confirm h4 {
    margin: 0 0 8px;
    font-size: 16px;
  }
  .oaiw-confirm p {
    margin: 0;
    color: #aab4bf;
    font-size: 12px;
    line-height: 1.5;
  }
  .oaiw-confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
  @media (max-width: 720px) {
    .oaiw-grid { grid-template-columns: 1fr; }
    .oaiw-table { min-width: 760px; }
    .oaiw-table-wrap { overflow-x: auto; }
  }
`;

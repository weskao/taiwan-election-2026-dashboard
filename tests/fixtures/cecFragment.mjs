// Synthetic CEC mayor fragment in the real page's shape (fake candidates only).
// candidates: [name, votes (number), rate (string), party, mark?] in ballot order.
// mark=false drops the leading 註記 (electmark) column, the layout used before 2026-11.
export function cecFragment({county,sent=100,total=100,candidates,mark=true}){
 const rows=candidates.map(([name,votes,rate,party,m=''],i)=>`<tr>
  ${mark?`<td class="electmark">
    ${m}
  </td>`:''}
  <td>
    ${i+1}
  </td>
  <td>
    ${name}
  </td>
  <td>
    男
  </td>
  <td class="numeric">
    ${votes.toLocaleString('en-US')}
  </td>
  <td class="numeric percentage">
    ${rate}
  </td>
  <td>
    ${party}
  </td>
 </tr>`).join('\n')
 return `<div id="vote-table-header">
<div class="vote-table-header-title"><img src="../assets/img/search.png" alt="" /> <b>${county} 縣市長選舉 候選人得票數</b></div>
<div class="vote-table-header-subtitle"><div class="bullet">應選人數: 1</div><div class="emph-right bullet">已送投票所數/總投票所數: ${sent}/${total}</div></div>
</div>
<div id="vote-table-content"><table class="tablesaw"><thead><tr>${mark?'<th>註記</th>':''}<th>號次</th><th>姓名</th><th>性別</th><th>得票數</th><th>得票率%</th><th>推薦之政黨</th></tr></thead>
<tbody>
${rows}
</tbody></table></div>
<div id="vote-table-footer"><table class="legend"><tr><td><b>註記說明:</b>&nbsp;</td><td class="electmark">◎</td><td>當選</td></tr></table><span>資料更新時間:&nbsp;11/28 23:04</span></div>`
}

// Synthetic CEC mayor fragment in the real page's shape (fake candidates only).
// candidates: [name, votes (number), rate (string), party] in ballot order.
export function cecFragment({county,sent=100,total=100,candidates}){
 const rows=candidates.map(([name,votes,rate,party],i)=>`<tr>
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
<div id="vote-table-content"><table class="tablesaw"><thead><tr><th>號次</th><th>姓名</th><th>性別</th><th>得票數</th><th>得票率%</th><th>推薦之政黨</th></tr></thead>
<tbody>
${rows}
</tbody></table></div>
<div id="vote-table-footer"><span>資料更新時間:&nbsp;11/28 23:04</span></div>`
}

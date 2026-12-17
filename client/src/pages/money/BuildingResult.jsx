import Card from '../../components/Card';
import Detail from '../../components/Detail';
import { taka } from '../quotes/quoteBits';
import { monthName } from './moneyBits';

// one building of the finance report: what came in, what went out and what is left
export default function BuildingResult({ building, month }) {
  const result = building.income - building.spending;
  return (
    <Card title={building.name}>
      <dl className="grid grid-cols-2 gap-5">
        <Detail label="Income">{taka(building.income)}</Detail>
        <Detail label="Spending">{taka(building.spending)}</Detail>
        <Detail label="Result">
          <span className={result < 0 ? 'text-danger' : 'text-success'}>{result < 0 ? '−' : ''}{taka(Math.abs(result))}</span>
        </Detail>
        <Detail label={`Collected, ${monthName(month)}`}>{building.collectionRate === null ? 'No bills yet' : `${building.collectionRate}%`}</Detail>
        <Detail label="Fund can spend">{taka(building.balance)}</Detail>
        <Detail label="Held for owners">{taka(building.owed)}</Detail>
        <Detail label="Open repairs">{building.openRepairs}</Detail>
      </dl>
    </Card>
  );
}

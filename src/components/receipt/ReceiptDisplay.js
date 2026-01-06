import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useSales } from '../../hooks/useSales';

const ReceiptContainer = styled.div`
  max-width: 800px;
  margin: 20px auto;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  font-family: 'Courier New', monospace;
  padding: 0;
  overflow: hidden;
`;

const Header = styled.div`
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  text-align: center;
`;

const CompanyName = styled.h1`
  margin: 0 0 5px 0;
  font-size: 24px;
  font-weight: bold;
`;

const ContentArea = styled.div`
  display: flex;
  min-height: 600px;
`;

const TableSection = styled.div`
  flex: 1;
  border-right: 1px solid #eee;
  background-color: #fafafa;
`;

const DetailSection = styled.div`
  flex: 1;
  background-color: white;
  max-height: 600px;
  overflow-y: auto;
`;

const SalesTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
`;

const TableHeader = styled.th`
  background-color: #f8f9fa;
  padding: 12px 8px;
  text-align: left;
  border-bottom: 2px solid #dee2e6;
  font-weight: bold;
  position: sticky;
  top: 0;
  z-index: 10;
`;

const TableRow = styled.tr`
  cursor: pointer;
  transition: background-color 0.2s;
  background-color: ${props => props.selected ? '#e3f2fd' : 'white'};
  
  &:hover {
    background-color: ${props => props.selected ? '#bbdefb' : '#f5f5f5'};
  }
  
  &:nth-child(even) {
    background-color: ${props => props.selected ? '#e3f2fd' : '#f9f9f9'};
  }
`;

const TableCell = styled.td`
  padding: 10px 8px;
  border-bottom: 1px solid #eee;
  vertical-align: middle;
`;

const PaymentBadge = styled.span`
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: bold;
  background-color: ${props => props.method === 'cash' ? '#4caf50' : '#2196f3'};
  color: white;
`;

const ReceiptDetail = styled.div`
  padding: 20px;
  font-family: 'Courier New', monospace;
`;

const DetailHeader = styled.div`
  text-align: center;
  border-bottom: 2px solid #333;
  padding-bottom: 15px;
  margin-bottom: 20px;
`;

const ReceiptInfo = styled.div`
  margin-bottom: 15px;
  font-size: 12px;
  color: #666;
`;

const ItemsTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  margin: 15px 0;
`;

const ItemTableHeader = styled.th`
  text-align: left;
  border-bottom: 1px solid #333;
  padding: 8px 4px;
  font-weight: bold;
`;

const ItemTableCell = styled.td`
  padding: 6px 4px;
  border-bottom: 1px dotted #ccc;
`;

const Total = styled.div`
  font-weight: bold;
  margin-top: 15px;
  font-size: 16px;
  text-align: right;
  border-top: 2px solid #333;
  padding-top: 10px;
`;

const PaymentInfo = styled.div`
  font-size: 12px;
  margin-top: 10px;
  color: #555;
  border-top: 1px dashed #ccc;
  padding-top: 10px;
`;

const FilterControls = styled.div`
  padding: 15px 20px;
  border-bottom: 1px solid #eee;
  background-color: #f8f9fa;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const FilterButton = styled.button`
  background: ${props => props.active ? '#667eea' : 'white'};
  color: ${props => props.active ? 'white' : '#333'};
  border: 1px solid #667eea;
  padding: 6px 12px;
  margin-right: 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.active ? '#5a6fd8' : '#f0f2ff'};
  }
`;

const SummaryStats = styled.div`
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: #666;
`;

const LoadingSpinner = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  font-size: 16px;
  color: #666;
`;

const ErrorMessage = styled.div`
  text-align: center;
  color: #ff4444;
  padding: 20px;
  font-size: 14px;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #888;
  font-style: italic;
`;

const ReceiptViewer = () => {
  const { getSales, loading, error } = useSales();
  const [receipts, setReceipts] = useState([]);
  const [filter, setFilter] = useState('today'); // 'today', 'all', 'cash', 'card'
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadReceipts = async () => {
    try {
      const salesData = await getSales();
      if (salesData) {
        const sortedReceipts = salesData.sort((a, b) => 
          new Date(b.timestamp) - new Date(a.timestamp)
        );
        setReceipts(sortedReceipts);
        
        // Auto-select first receipt if none selected
        if (!selectedReceipt && sortedReceipts.length > 0) {
          setSelectedReceipt(sortedReceipts[0]);
        }
      }
    } catch (err) {
      console.error('Error loading receipts:', err);
    }
  };

  useEffect(() => {
    loadReceipts();
    const interval = setInterval(loadReceipts, 30000);
    return () => clearInterval(interval);
  }, []);

  const getTodaysReceipts = () => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    return receipts.filter(receipt => {
      const receiptDate = new Date(receipt.timestamp);
      return receiptDate >= todayStart;
    });
  };

  const getFilteredReceipts = () => {
    let filtered = receipts;
    
    if (filter === 'today') {
      filtered = getTodaysReceipts();
    } else if (filter === 'cash' || filter === 'card') {
      filtered = receipts.filter(receipt => 
        receipt.paymentMethod.toLowerCase() === filter.toLowerCase()
      );
    }
    
    return filtered;
  };

  const filteredReceipts = getFilteredReceipts();
  const todaysReceipts = getTodaysReceipts();
  
  const totalToday = todaysReceipts.reduce((sum, receipt) => sum + receipt.total, 0);
  const cashToday = todaysReceipts.filter(r => r.paymentMethod.toLowerCase() === 'cash').length;
  const cardToday = todaysReceipts.filter(r => r.paymentMethod.toLowerCase() === 'card').length;

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPaymentMethodDisplay = (method) => {
    return method.toLowerCase() === 'cash' ? 'Espèces' : 'Carte';
  };

  const handleReceiptClick = (receipt) => {
    setSelectedReceipt(receipt);
  };

  if (loading) {
    return (
      <ReceiptContainer>
        <Header>
          <CompanyName>Boutique</CompanyName>
          <div>Chargement des ventes...</div>
        </Header>
        <LoadingSpinner>
          <div>⏳ Chargement en cours...</div>
        </LoadingSpinner>
      </ReceiptContainer>
    );
  }

  if (error) {
    return (
      <ReceiptContainer>
        <Header>
          <CompanyName>Boutique</CompanyName>
          <div>Erreur de chargement</div>
        </Header>
        <ErrorMessage>
          ❌ Erreur lors du chargement: {error}
          <br />
          <button 
            onClick={loadReceipts}
            style={{
              marginTop: '10px',
              padding: '8px 16px',
              background: '#ff4444',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Réessayer
          </button>
        </ErrorMessage>
      </ReceiptContainer>
    );
  }

  return (
    <ReceiptContainer>
      <Header>
        <CompanyName>Boutique</CompanyName>
        <div>Système de ventes - Vue détaillée</div>
      </Header>

      <FilterControls>
        <div>
          <FilterButton 
            active={filter === 'today'} 
            onClick={() => setFilter('today')}
          >
            Aujourd'hui ({todaysReceipts.length})
          </FilterButton>
          <FilterButton 
            active={filter === 'all'} 
            onClick={() => setFilter('all')}
          >
            Toutes ({receipts.length})
          </FilterButton>
          <FilterButton 
            active={filter === 'cash'} 
            onClick={() => setFilter('cash')}
          >
            Espèces ({receipts.filter(r => r.paymentMethod.toLowerCase() === 'cash').length})
          </FilterButton>
          <FilterButton 
            active={filter === 'card'} 
            onClick={() => setFilter('card')}
          >
            Carte ({receipts.filter(r => r.paymentMethod.toLowerCase() === 'card').length})
          </FilterButton>
        </div>
        
        <SummaryStats>
          <div><strong>Total aujourd'hui:</strong> {totalToday.toFixed(2)} €</div>
          <div><strong>Espèces:</strong> {cashToday}</div>
          <div><strong>Carte:</strong> {cardToday}</div>
        </SummaryStats>
      </FilterControls>

      <ContentArea>
        <TableSection>
          {filteredReceipts.length === 0 ? (
            <EmptyState>
              Aucune vente trouvée pour le filtre sélectionné
            </EmptyState>
          ) : (
            <SalesTable>
              <thead>
                <tr>
                  <TableHeader>Heure</TableHeader>
                  <TableHeader>ID</TableHeader>
                  <TableHeader>Total</TableHeader>
                  <TableHeader>Paiement</TableHeader>
                  <TableHeader>Articles</TableHeader>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.map((receipt) => (
                  <TableRow 
                    key={receipt.id}
                    selected={selectedReceipt?.id === receipt.id}
                    onClick={() => handleReceiptClick(receipt)}
                  >
                    <TableCell>{formatTime(receipt.timestamp)}</TableCell>
                    <TableCell>#{receipt.id.slice(-6)}</TableCell>
                    <TableCell><strong>{receipt.total.toFixed(2)} €</strong></TableCell>
                    <TableCell>
                      <PaymentBadge method={receipt.paymentMethod}>
                        {getPaymentMethodDisplay(receipt.paymentMethod)}
                      </PaymentBadge>
                    </TableCell>
                    <TableCell>{receipt.products.length}</TableCell>
                  </TableRow>
                ))}
              </tbody>
            </SalesTable>
          )}
        </TableSection>

        <DetailSection>
          {selectedReceipt ? (
            <ReceiptDetail>
              <DetailHeader>
                <h2>REÇU DE VENTE</h2>
                <div>Boutique</div>
                <div style={{ fontSize: '12px', marginTop: '5px' }}>
                  Merci pour votre achat
                </div>
              </DetailHeader>

              <ReceiptInfo>
                <div><strong>Reçu #{selectedReceipt.id}</strong></div>
                <div>Date: {formatDate(selectedReceipt.timestamp)}</div>
              </ReceiptInfo>

              <ItemsTable>
                <thead>
                  <tr>
                    <ItemTableHeader>Produit</ItemTableHeader>
                    <ItemTableHeader>Qté</ItemTableHeader>
                    <ItemTableHeader>P.U.</ItemTableHeader>
                    <ItemTableHeader>Total</ItemTableHeader>
                  </tr>
                </thead>
                <tbody>
                  {selectedReceipt.products.map((product, idx) => (
                    <tr key={idx}>
                      <ItemTableCell>{product.barcode}</ItemTableCell>
                      <ItemTableCell>{product.quantity}</ItemTableCell>
                      <ItemTableCell>{product.price.toFixed(2)} €</ItemTableCell>
                      <ItemTableCell><strong>{(product.price * product.quantity).toFixed(2)} €</strong></ItemTableCell>
                    </tr>
                  ))}
                </tbody>
              </ItemsTable>

              <Total>TOTAL À PAYER: {selectedReceipt.total.toFixed(2)} €</Total>
              
              <PaymentInfo>
                <div><strong>Méthode de paiement:</strong> {getPaymentMethodDisplay(selectedReceipt.paymentMethod)}</div>
                {selectedReceipt.paymentMethod === 'cash' && selectedReceipt.cashReceived !== undefined && (
                  <>
                    <div><strong>Montant reçu:</strong> {selectedReceipt.cashReceived.toFixed(2)} €</div>
                    <div><strong>Monnaie rendue:</strong> {(selectedReceipt.change || 0).toFixed(2)} €</div>
                  </>
                )}
                <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '11px' }}>
                  ═══════════════════════════════
                  <br />
                  Merci de votre visite !
                  <br />
                  À bientôt !
                </div>
              </PaymentInfo>
            </ReceiptDetail>
          ) : (
            <EmptyState>
              Sélectionnez une vente pour voir les détails du reçu
            </EmptyState>
          )}
        </DetailSection>
      </ContentArea>
    </ReceiptContainer>
  );
};

export default ReceiptViewer;
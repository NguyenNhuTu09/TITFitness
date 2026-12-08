const Loading = ({ text = 'Đang tải' }) => (
  <div className='loading d-flex flex-column align-items-center p-4'>
    <div className='spinner-border text-primary' role='status' />
    <p className='mt-2'>{text}</p>
  </div>
)
export default Loading

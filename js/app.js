

      firebase.initializeApp(firebaseConfig);
      const db = firebase.firestore();
      const auth = firebase.auth();

      // Elementos del DOM
      const taskInput = document.getElementById('taskInput');
      const assignedInput = document.getElementById('assignedInput');
      const statusInput = document.getElementById('statusInput');
      const priorityInput = document.getElementById('priorityInput');
      const addTaskBtn = document.getElementById('addTaskBtn');
      const pendingTasks = document.getElementById('pendingTasks');
      const doneTasks = document.getElementById('doneTasks');
      const boardTitle = document.getElementById('boardTitle');
      const boardList = document.getElementById('boardList');
      const boardInput = document.getElementById('boardInput');
      const addBoardBtn = document.getElementById('addBoardBtn');
      const loginBtn = document.getElementById('loginBtn');
      const logoutBtn = document.getElementById('logoutBtn');
      const userInfo = document.getElementById('userInfo');

      let currentBoardId = null;
      let currentUser = null;

      // Login Google
      loginBtn.addEventListener('click', async () => {
        const provider = new firebase.auth.GoogleAuthProvider();
        await auth.signInWithPopup(provider);
      });

      logoutBtn.addEventListener('click', async () => {
        await auth.signOut();
      });

      // Cambio de estado de usuario
      auth.onAuthStateChanged(user => {
        if(user){
          currentUser = user;
          userInfo.textContent = user.email;
          loginBtn.style.display = 'none';
          logoutBtn.style.display = 'block';
          boardInput.disabled = false;
          addBoardBtn.disabled = false;
          enableTaskForm();
          loadBoards();
        } else {
          currentUser = null;
          userInfo.textContent = 'No autenticado';
          loginBtn.style.display = 'block';
          logoutBtn.style.display = 'none';
          boardInput.disabled = true;
          addBoardBtn.disabled = true;
          disableTaskForm();
          boardList.innerHTML = '';
          boardTitle.textContent = 'Inicia sesión para ver tus tableros';
          pendingTasks.innerHTML = '';
          doneTasks.innerHTML = '';
        }
      });

      // Crear tablero
      addBoardBtn.addEventListener('click', async () => {
        const name = boardInput.value.trim();
        if (name) {
          await db.collection('boards').add({ name });
          boardInput.value = '';
        }
      });

      // Cargar tableros
      const loadBoards = () => {
        db.collection('boards').onSnapshot(tableros => {
          boardList.innerHTML = '';
          tableros.forEach(doc => {
            const board = doc.data();
            const li = document.createElement('li');
            li.className = 'list-group-item list-group-item-action';
            li.textContent = board.name;
            li.onclick = () => selectBoard(doc.id, board.name);
            boardList.appendChild(li);
          });
        });
      };

      // Seleccionar tablero
      const selectBoard = (id, name) => {
        currentBoardId = id;
        boardTitle.textContent = `📋 ${name}`;
        enableTaskForm();
        loadTasks();
      };

      // Cargar tareas
      const loadTasks = () => {
        if (!currentBoardId) return;
        db.collection('tasks')
          .where('boardId', '==', currentBoardId)
          .onSnapshot(tareas => {
            pendingTasks.innerHTML = '';
            doneTasks.innerHTML = '';
            tareas.forEach(doc => {
              const task = doc.data();
              const li = document.createElement('li');
              li.className = 'list-group-item';
              li.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <strong>${task.text}</strong> 
                    <small class="text-muted">👤 ${task.assigned}</small>
                    <span class="badge bg-${getstatusColor(task.status)}">${task.status}</span>
                    <span class="badge bg-${getPriorityColor(task.priority)}">${task.priority}</span>
                  </div>
                  <div>
                    <button class="btn btn-danger btn-sm">🗑️</button>
                  </div>
                </div>`;
              li.querySelector('button').onclick = () => db.collection('tasks').doc(doc.id).delete();
              if (task.done) {
                doneTasks.appendChild(li);
              } else {
                pendingTasks.appendChild(li);
              }
            });
          });
      };

      // Helpers de color
      const getstatusColor = status => {
        switch (status) {
          case 'Pendiente': return 'secondary';
          case 'En progreso': return 'info';
          case 'Bloqueado': return 'warning';
          case 'Hecho': return 'success';
          default: return 'dark';
        }
      };

      const getPriorityColor = priority => {
        switch (priority) {
          case 'Alta': return 'danger';
          case 'Media': return 'primary';
          case 'Baja': return 'success';
          default: return 'secondary';
        }
      };

      // Habilitar/deshabilitar formulario
      const enableTaskForm = () => {
        taskInput.disabled = false;
        assignedInput.disabled = false;
        statusInput.disabled = false;
        priorityInput.disabled = false;
        addTaskBtn.disabled = false;
      };

      const disableTaskForm = () => {
        taskInput.disabled = true;
        assignedInput.disabled = true;
        statusInput.disabled = true;
        priorityInput.disabled = true;
        addTaskBtn.disabled = true;
      };

      // Crear tarea
      addTaskBtn.addEventListener('click', async () => {
        const text = taskInput.value.trim();
        const assigned = assignedInput.value.trim();
        const status = statusInput.value;
        const priority = priorityInput.value;
        if (text && assigned && currentBoardId && currentUser) {
          await db.collection('tasks').add({
            text,
            assigned,
            status,
            priority,
            done: status === 'Hecho',
            boardId: currentBoardId,
            userId: currentUser.uid
          });
          taskInput.value = '';
          assignedInput.value = '';
          statusInput.value = 'Pendiente';
          priorityInput.value = 'Media';
        } else {
          alert('Por favor, selecciona un tablero y escribe una tarea.');
        }
      });

      // Permitir Enter en input de tarea
      taskInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') {
          addTaskBtn.click();
        }
      });


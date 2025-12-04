document.addEventListener('DOMContentLoaded', () => {
    // === Элементы DOM ===
    const preloader = document.getElementById('preloader');
    const welcomeScreen = document.getElementById('welcome-screen');
    const startButton = document.getElementById('start-button');
    const mainApp = document.getElementById('main-app');
    const taskLists = document.querySelectorAll('.task-list');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskModal = document.getElementById('task-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const saveTaskBtn = document.getElementById('save-task-btn');
    const taskTitleInput = document.getElementById('task-title');
    const taskDescriptionInput = document.getElementById('task-description');
    const taskPrioritySelect = document.getElementById('task-priority');
    const priorityFilter = document.getElementById('priority-filter');

    // Хранение задач
    let tasks = JSON.parse(localStorage.getItem('kanbanTasks')) || [];

    // === 1. Управление Экранами (Preloader & Welcome) ===
    setTimeout(() => {
        // Скрываем прелоадер (активирует CSS-переход с размытием)
        preloader.classList.add('hidden');
        // Показываем приветственный экран (активирует CSS-анимации выплывания)
        setTimeout(() => {
            welcomeScreen.classList.remove('hidden');
        }, 600); 
    }, 2500); // 2.5 секунды анимации загрузки

    startButton.addEventListener('click', () => {
        // Скрываем приветственный экран
        welcomeScreen.classList.add('hidden');
        // Показываем основное приложение
        setTimeout(() => {
            mainApp.classList.add('visible');
        }, 300); // Плавный переход
    });

    // === 2. Хранение и Отрисовка Задач ===

    function saveTasks() {
        localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
    }

    function updateTaskCount() {
        document.querySelectorAll('.column').forEach(column => {
            const status = column.getAttribute('data-status');
            const count = tasks.filter(t => t.status === status).length;
            column.querySelector('.task-count').textContent = count;
        });
    }

    function renderTasks() {
        // Очистка всех списков
        taskLists.forEach(list => list.innerHTML = '');

        const currentFilter = priorityFilter.value;

        // Фильтруем и сортируем задачи по статусу
        const filteredTasks = tasks.filter(task => 
            currentFilter === 'all' || task.priority === currentFilter
        );

        // Распределяем отфильтрованные задачи по колонкам
        filteredTasks.forEach(task => {
            const taskCard = document.createElement('div');
            taskCard.className = `task-card`;
            taskCard.setAttribute('draggable', true);
            taskCard.setAttribute('data-id', task.id);
            taskCard.setAttribute('data-priority', task.priority);

            taskCard.innerHTML = `
                <h4>${task.title}</h4>
                ${task.description ? `<p>${task.description}</p>` : ''}
                <span class="priority-tag priority-${task.priority}">${task.priority === 'high' ? 'Высокий' : task.priority === 'medium' ? 'Средний' : 'Низкий'}</span>
            `;

            document.getElementById(`${task.status}-list`).appendChild(taskCard);
        });

        updateTaskCount();
        addDragListeners();
    }

    // === 3. Модальное Окно для Задачи ===

    addTaskBtn.addEventListener('click', () => {
        taskModal.classList.remove('hidden');
        taskTitleInput.focus();
    });

    closeModalBtn.addEventListener('click', () => {
        taskModal.classList.add('hidden');
        taskTitleInput.value = '';
        taskDescriptionInput.value = '';
        taskPrioritySelect.value = 'high';
    });

    saveTaskBtn.addEventListener('click', () => {
        const title = taskTitleInput.value.trim();
        const description = taskDescriptionInput.value.trim();
        const priority = taskPrioritySelect.value;

        if (title) {
            const newTask = {
                id: Date.now(),
                title: title,
                description: description,
                priority: priority,
                status: 'backlog'
            };
            tasks.push(newTask);
            saveTasks();
            renderTasks();
            closeModalBtn.click();
        } else {
            alert('Пожалуйста, введите название задачи.');
        }
    });

    // === 4. Фильтрация ===

    priorityFilter.addEventListener('change', renderTasks);

    // === 5. Drag and Drop Логика ===

    let draggedTask = null;

    function handleDragStart(e) {
        draggedTask = this;
        setTimeout(() => this.classList.add('dragging'), 0);
    }

    function handleDragEnd(e) {
        this.classList.remove('dragging');
        draggedTask = null;
    }

    function handleDragOver(e) {
        e.preventDefault();
    }

    function handleDrop(e) {
        e.preventDefault();
        const targetList = this;

        if (draggedTask) {
            const newStatus = targetList.closest('.column').getAttribute('data-status');
            const taskId = parseInt(draggedTask.getAttribute('data-id'));
            
            // Найти элемент, после которого нужно вставить
            const afterElement = getDragAfterElement(targetList, e.clientY);

            // Обновление статуса в массиве tasks
            const taskIndex = tasks.findIndex(t => t.id === taskId);
            
            if (taskIndex !== -1) {
                const taskToMove = tasks.splice(taskIndex, 1)[0];
                taskToMove.status = newStatus;
                
                // Вставка в массив tasks для сохранения порядка
                if (afterElement == null) {
                    // Вставка в конец списка
                    tasks.push(taskToMove);
                } else {
                    // Ищем индекс элемента, перед которым нужно вставить
                    const nextTaskId = parseInt(afterElement.getAttribute('data-id'));
                    let insertIndex = tasks.findIndex(t => t.id === nextTaskId);
                    
                    if (insertIndex !== -1) {
                        tasks.splice(insertIndex, 0, taskToMove);
                    } else {
                        // Если afterElement не найден в tasks (крайний случай), просто вставляем в конец
                        tasks.push(taskToMove); 
                    }
                }
                
                saveTasks();
                renderTasks(); 
            }
        }
    }
    
    // Вспомогательная функция для определения места вставки
    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }


    function addDragListeners() {
        document.querySelectorAll('.task-card').forEach(card => {
            card.removeEventListener('dragstart', handleDragStart);
            card.removeEventListener('dragend', handleDragEnd);
            card.addEventListener('dragstart', handleDragStart);
            card.addEventListener('dragend', handleDragEnd);
        });

        taskLists.forEach(list => {
            list.removeEventListener('dragover', handleDragOver);
            list.removeEventListener('drop', handleDrop);
            list.addEventListener('dragover', handleDragOver);
            list.addEventListener('drop', handleDrop);
        });
    }

    // Инициализация при загрузке
    renderTasks();
});